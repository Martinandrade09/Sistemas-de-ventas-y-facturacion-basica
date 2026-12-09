<?php
require_once __DIR__ . '/../config/Database.php';

class Caja {
    private PDO $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function obtenerCajaAbiertaUsuario(int $idUsuario): ?array {
        $stmt = $this->db->prepare("SELECT c.*, u.usuario AS cajero_nombre 
                                    FROM cajas c 
                                    INNER JOIN usuarios u ON c.id_usuario = u.id_usuario 
                                    WHERE c.id_usuario = :id_usuario AND c.estado = 'ABIERTA' 
                                    LIMIT 1");
        $stmt->execute([':id_usuario' => $idUsuario]);
        $res = $stmt->fetch();
        return $res ?: null;
    }

    public function obtenerPorId(int $idCaja): ?array {
        $stmt = $this->db->prepare("SELECT c.*, u.usuario AS cajero_nombre 
                                    FROM cajas c 
                                    INNER JOIN usuarios u ON c.id_usuario = u.id_usuario 
                                    WHERE c.id_caja = :id LIMIT 1");
        $stmt->execute([':id' => $idCaja]);
        $res = $stmt->fetch();
        return $res ?: null;
    }

    public function abrirCaja(int $idUsuario, float $saldoInicial): array {
        if ($saldoInicial < 0) {
            throw new InvalidArgumentException('El saldo inicial no puede ser negativo');
        }

        $this->db->beginTransaction();
        try {
            // Verificar si el usuario ya tiene una caja abierta con FOR UPDATE
            $existente = $this->obtenerCajaAbiertaUsuario($idUsuario);
            if ($existente) {
                throw new Exception("El usuario ya cuenta con la caja #{$existente['id_caja']} en estado ABIERTA.");
            }

            $stmt = $this->db->prepare("INSERT INTO cajas (id_usuario, saldo_inicial, estado, fecha_apertura) 
                                        VALUES (:id_usuario, :saldo_inicial, 'ABIERTA', NOW())");
            $stmt->execute([
                ':id_usuario'     => $idUsuario,
                ':saldo_inicial' => $saldoInicial
            ]);
            $idCaja = (int)$this->db->lastInsertId();

            $this->db->commit();
            return $this->obtenerPorId($idCaja);
        } catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function calcularArqueo(int $idCaja): array {
        $caja = $this->obtenerPorId($idCaja);
        if (!$caja) {
            throw new Exception("Caja no encontrada");
        }

        // Obtener movimientos agrupados por tipo y método
        $stmt = $this->db->prepare("SELECT tipo, metodo, SUM(monto) AS total,
                                        COUNT(id_pago) AS pagos,
                                        SUM(CASE WHEN id_pago IS NOT NULL THEN monto ELSE 0 END) AS importe_pagos
                                    FROM movimientos_caja 
                                    WHERE id_caja = :id_caja 
                                    GROUP BY tipo, metodo");
        $stmt->execute([':id_caja' => $idCaja]);
        $movimientos = $stmt->fetchAll();

        $ingresosEfectivo = 0.0;
        $egresosEfectivo = 0.0;
        $devolucionesEfectivo = 0.0;
        $ingresosTransferencia = 0.0;
        $egresosTransferencia = 0.0;
        $devolucionesTransferencia = 0.0;
        $ventasCobradas = 0;
        $totalVentas = 0.0;

        foreach ($movimientos as $m) {
            $monto = (float)$m['total'];
            if ($m['tipo'] === 'INGRESO') {
                $ventasCobradas += (int)$m['pagos'];
                $totalVentas += (float)$m['importe_pagos'];
            }
            if ($m['metodo'] === 'EFECTIVO') {
                if ($m['tipo'] === 'INGRESO') $ingresosEfectivo += $monto;
                if ($m['tipo'] === 'EGRESO') $egresosEfectivo += $monto;
                if ($m['tipo'] === 'DEVOLUCION') $devolucionesEfectivo += $monto;
            } elseif ($m['metodo'] === 'TRANSFERENCIA') {
                if ($m['tipo'] === 'INGRESO') $ingresosTransferencia += $monto;
                if ($m['tipo'] === 'EGRESO') $egresosTransferencia += $monto;
                if ($m['tipo'] === 'DEVOLUCION') $devolucionesTransferencia += $monto;
            }
        }

        $saldoInicial = (float)$caja['saldo_inicial'];
        $saldoEsperadoEfectivo = round($saldoInicial + $ingresosEfectivo - $egresosEfectivo - $devolucionesEfectivo, 2);
        $totalBanco = round($ingresosTransferencia - $egresosTransferencia - $devolucionesTransferencia, 2);

        return [
            'id_caja'                   => $idCaja,
            'cajero'                    => $caja['cajero_nombre'],
            'estado'                    => $caja['estado'],
            'fecha_apertura'            => $caja['fecha_apertura'],
            'fecha_cierre'              => $caja['fecha_cierre'],
            'saldo_inicial'             => $saldoInicial,
            'ingresos_efectivo'         => $ingresosEfectivo,
            'egresos_efectivo'          => $egresosEfectivo,
            'devoluciones_efectivo'     => $devolucionesEfectivo,
            'saldo_esperado_efectivo'   => $saldoEsperadoEfectivo,
            'ingresos_transferencia'    => $ingresosTransferencia,
            'egresos_transferencia'    => $egresosTransferencia,
            'devoluciones_transferencia'=> $devolucionesTransferencia,
            'total_transferencias'      => $totalBanco,
            'total_general_en_caja'     => round($saldoEsperadoEfectivo + $totalBanco, 2),
            'ventas_cobradas'           => $ventasCobradas,
            'total_ventas_cobradas'     => round($totalVentas, 2),
        ];
    }

    public function cerrarCaja(int $idCaja, ?float $montoFisicoContado): array {
        if ($montoFisicoContado !== null && (!is_finite($montoFisicoContado) || $montoFisicoContado < 0 ||
            $montoFisicoContado > 9999999999.99 || round($montoFisicoContado, 2) !== $montoFisicoContado)) {
            throw new InvalidArgumentException('Ingresa un monto de efectivo válido con máximo dos decimales.');
        }
        $this->db->beginTransaction();
        try {
            // Bloqueo pesimista de la caja
            $stmtLock = $this->db->prepare("SELECT * FROM cajas WHERE id_caja = :id FOR UPDATE");
            $stmtLock->execute([':id' => $idCaja]);
            $caja = $stmtLock->fetch();

            if (!$caja) {
                throw new Exception('Caja no encontrada');
            }

            if ($caja['estado'] !== 'ABIERTA') {
                throw new Exception('La caja ya se encuentra CERRADA.');
            }

            $arqueo = $this->calcularArqueo($idCaja);
            $saldoEsperado = $arqueo['saldo_esperado_efectivo'];
            $saldoFinal = $montoFisicoContado ?? $saldoEsperado;
            if ($saldoFinal < 0 || $saldoFinal > 9999999999.99) {
                throw new InvalidArgumentException('El efectivo esperado está fuera del rango válido. Revisa los movimientos del turno.');
            }
            $diferencia = $montoFisicoContado === null ? null : round($montoFisicoContado - $saldoEsperado, 2);
            $salidas = $this->listarMovimientos($idCaja, true);

            // Actualizar cierre de caja
            $stmtClose = $this->db->prepare("UPDATE cajas SET 
                saldo_final = :saldo_final,
                estado = 'CERRADA',
                fecha_cierre = NOW() 
                WHERE id_caja = :id");
            $stmtClose->execute([
                ':saldo_final' => $saldoFinal,
                ':id'          => $idCaja
            ]);

            $cajaCerrada = $this->obtenerPorId($idCaja);
            $arqueo['estado'] = $cajaCerrada['estado'];
            $arqueo['fecha_cierre'] = $cajaCerrada['fecha_cierre'];
            $this->db->commit();

            return [
                'caja'                   => $cajaCerrada,
                'arqueo'                 => $arqueo,
                'salidas'                => $salidas,
                'saldo_esperado'         => $saldoEsperado,
                'monto_fisico_contado'   => $montoFisicoContado,
                'diferencia'             => $diferencia,
                'estado_arqueo'          => $diferencia === null ? 'SIN_CONTEO' :
                    ($diferencia === 0.0 ? 'CUADRADO' : ($diferencia > 0 ? 'SOBRANTE' : 'FALTANTE'))
            ];
        } catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function listarMovimientos(int $idCaja, bool $soloSalidas = false): array {
        $filtro = $soloSalidas ? " AND mc.tipo IN ('EGRESO', 'DEVOLUCION')" : '';
        $stmt = $this->db->prepare("SELECT mc.*, u.usuario AS registrado_por, p.metodo AS metodo_pago, p.referencia 
                                    FROM movimientos_caja mc 
                                    INNER JOIN usuarios u ON mc.id_usuario = u.id_usuario 
                                    LEFT JOIN pagos p ON mc.id_pago = p.id_pago 
                                    WHERE mc.id_caja = :id_caja" . $filtro . "
                                    ORDER BY mc.fecha DESC, mc.id_movimiento_caja DESC");
        $stmt->execute([':id_caja' => $idCaja]);
        return $stmt->fetchAll();
    }

    public function registrarMovimientoManual(int $idCaja, int $idUsuario, string $tipo, string $metodo, float $monto, string $concepto): array {
        if (!in_array($tipo, ['INGRESO', 'EGRESO'])) {
            throw new InvalidArgumentException('Solo se permiten tipos INGRESO o EGRESO manual');
        }

        if (!in_array($metodo, ['EFECTIVO', 'TRANSFERENCIA'])) {
            throw new InvalidArgumentException('Método de pago no válido');
        }

        if (!is_finite($monto) || $monto <= 0 || $monto > 9999999999.99 || round($monto, 2) !== $monto) {
            throw new InvalidArgumentException('Ingresa un monto positivo con máximo dos decimales.');
        }

        $concepto = trim($concepto);
        if (preg_match('/^.{1,255}$/usD', $concepto) !== 1) {
            throw new InvalidArgumentException('El motivo del movimiento es obligatorio y admite hasta 255 caracteres.');
        }

        $this->db->beginTransaction();
        try {
            $stmtCaja = $this->db->prepare("SELECT estado FROM cajas WHERE id_caja = :id FOR UPDATE");
            $stmtCaja->execute([':id' => $idCaja]);
            if ($stmtCaja->fetchColumn() !== 'ABIERTA') {
                throw new Exception('No se pueden registrar movimientos en una caja CERRADA o inexistente.');
            }

            $stmt = $this->db->prepare("INSERT INTO movimientos_caja
                (id_caja, tipo, metodo, monto, concepto, id_pago, id_usuario, fecha)
                VALUES (:id_caja, :tipo, :metodo, :monto, :concepto, NULL, :id_usuario, NOW())");
            $stmt->execute([
                ':id_caja'    => $idCaja,
                ':tipo'       => $tipo,
                ':metodo'     => $metodo,
                ':monto'      => $monto,
                ':concepto'   => $concepto,
                ':id_usuario' => $idUsuario
            ]);

            $resultado = ['id_movimiento_caja' => (int)$this->db->lastInsertId(), 'monto' => $monto, 'tipo' => $tipo];
            $this->db->commit();
            return $resultado;
        } catch (Exception $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }
}

