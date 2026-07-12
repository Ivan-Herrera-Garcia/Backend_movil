import nodemailer from 'nodemailer';
import { env } from '../config/env';

// ── Plantilla HTML para alerta de stock mínimo ─────────────

function buildStockAlertHtml(params: {
  productoNombre: string;
  sku: string;
  stockActual: number;
  stockMinimo: number;
  usuarioNombre: string;
}): string {
  const { productoNombre, sku, stockActual, stockMinimo, usuarioNombre } = params;
  const porcentaje = Math.min(100, Math.round((stockActual / stockMinimo) * 100));
  const colorBarra = stockActual === 0 ? '#ef4444' : '#f97316';

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Alerta de Stock Mínimo</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
               style="background:#ffffff;border-radius:12px;overflow:hidden;
                      box-shadow:0 4px 20px rgba(0,0,0,0.08);">

          <!-- Encabezado -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e293b 0%,#334155 100%);
                       padding:32px 40px;text-align:center;">
              <div style="font-size:36px;margin-bottom:8px;">⚠️</div>
              <h1 style="color:#f97316;margin:0;font-size:22px;font-weight:700;
                         letter-spacing:-0.5px;">
                Alerta: Stock Mínimo Alcanzado
              </h1>
              <p style="color:#94a3b8;margin:8px 0 0;font-size:13px;">
                Sistema de Gestión de Inventario
              </p>
            </td>
          </tr>

          <!-- Cuerpo -->
          <tr>
            <td style="padding:36px 40px;">

              <!-- Producto info -->
              <div style="background:#f8fafc;border-left:4px solid #f97316;
                          border-radius:0 8px 8px 0;padding:20px 24px;margin-bottom:28px;">
                <p style="margin:0 0 4px;color:#64748b;font-size:12px;
                           text-transform:uppercase;letter-spacing:0.5px;">Producto</p>
                <h2 style="margin:0 0 4px;color:#1e293b;font-size:20px;font-weight:700;">
                  ${productoNombre}
                </h2>
                <p style="margin:0;color:#64748b;font-size:13px;">SKU: <strong>${sku}</strong></p>
              </div>

              <!-- Stock info -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td width="50%" style="padding:0 8px 0 0;">
                    <div style="background:#fef2f2;border-radius:10px;
                                padding:20px;text-align:center;">
                      <p style="margin:0 0 4px;color:#ef4444;font-size:11px;
                                 text-transform:uppercase;font-weight:600;">Stock Actual</p>
                      <p style="margin:0;color:#ef4444;font-size:36px;font-weight:800;">
                        ${stockActual}
                      </p>
                      <p style="margin:0;color:#fca5a5;font-size:11px;">unidades</p>
                    </div>
                  </td>
                  <td width="50%" style="padding:0 0 0 8px;">
                    <div style="background:#fff7ed;border-radius:10px;
                                padding:20px;text-align:center;">
                      <p style="margin:0 0 4px;color:#f97316;font-size:11px;
                                 text-transform:uppercase;font-weight:600;">Stock Mínimo</p>
                      <p style="margin:0;color:#f97316;font-size:36px;font-weight:800;">
                        ${stockMinimo}
                      </p>
                      <p style="margin:0;color:#fdba74;font-size:11px;">unidades</p>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Barra de progreso -->
              <p style="margin:0 0 8px;color:#475569;font-size:13px;font-weight:600;">
                Nivel de stock: ${porcentaje}%
              </p>
              <div style="background:#e2e8f0;border-radius:999px;height:10px;overflow:hidden;">
                <div style="background:${colorBarra};width:${porcentaje}%;
                            height:100%;border-radius:999px;
                            transition:width 0.3s ease;"></div>
              </div>

              <!-- Descripción -->
              <p style="margin:24px 0 0;color:#475569;font-size:14px;line-height:1.6;">
                El movimiento fue registrado por <strong>${usuarioNombre}</strong>.
                Se recomienda reabastecer el inventario a la brevedad posible.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:20px 40px;text-align:center;
                       border-top:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">
                Este es un mensaje automático del Sistema de Gestión de Inventario.<br/>
                Por favor no respondas directamente a este correo.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

// ── Creación del transporter (lazy y con try-catch) ────────

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  if (!env.mail.isConfigured) {
    return null;
  }

  try {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: env.mail.user,
        clientId: env.mail.clientId,
        clientSecret: env.mail.clientSecret,
        refreshToken: env.mail.refreshToken,
      },
    });
    return transporter;
  } catch (error) {
    console.warn(
      '⚠️  No se pudo inicializar el transporter de correo:',
      (error as Error).message
    );
    return null;
  }
}

// ── Función pública: enviar alerta de stock mínimo ─────────

export interface StockAlertParams {
  productoNombre: string;
  sku: string;
  stockActual: number;
  stockMinimo: number;
  usuarioNombre: string;
}

export async function sendStockAlert(params: StockAlertParams): Promise<void> {
  // Si no hay credenciales configuradas, loguea y sale sin error
  if (!env.mail.isConfigured) {
    console.warn(
      `📧 [CORREO DESACTIVADO] Alerta de stock para "${params.productoNombre}" ` +
      `(${params.stockActual}/${params.stockMinimo}). ` +
      'Configura las credenciales de Gmail en .env para activar el envío.'
    );
    return;
  }

  const mailer = getTransporter();
  if (!mailer) {
    console.warn('📧 [CORREO DESACTIVADO] El transporter no pudo inicializarse.');
    return;
  }

  const recipients = env.mail.recipients
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean);

  if (recipients.length === 0) {
    console.warn('📧 [CORREO] No hay destinatarios configurados en ALERT_RECIPIENTS.');
    return;
  }

  try {
    await mailer.sendMail({
      from: `"Inventario – Alertas" <${env.mail.user}>`,
      to: recipients.join(', '),
      subject: `⚠️ Stock Mínimo: ${params.productoNombre} (SKU: ${params.sku})`,
      html: buildStockAlertHtml(params),
    });

    console.log(`📧 Alerta de stock enviada para "${params.productoNombre}" a: ${recipients.join(', ')}`);
  } catch (error) {
    // El error de correo NUNCA debe romper la operación principal
    console.error(
      `❌ Error al enviar alerta de stock para "${params.productoNombre}":`,
      (error as Error).message
    );
  }
}
