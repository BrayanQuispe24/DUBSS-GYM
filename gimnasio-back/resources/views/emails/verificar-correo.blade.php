<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Código de Verificación - Gimnasio UAGRM</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: 'Segoe UI', Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F1F5F9; padding: 30px 15px;">
        <tr>
            <td align="center">
                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);">
                    <tr>
                        <td align="center" style="background: linear-gradient(135deg, #001C38 0%, #003B70 50%, #990000 100%); padding: 32px 25px; color: #FFFFFF; text-align: center;">
                            <div style="width: 52px; height: 52px; background: #990000; border-radius: 12px; display: inline-block; line-height: 52px; text-align: center; color: #FFFFFF; font-size: 18px; font-weight: 800; border: 1px solid rgba(255, 255, 255, 0.2); margin-bottom: 10px;">
                                FIT
                            </div>
                            <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase;">
                                FITGO <span style="color: #FF4D4D;">UAGRM</span>
                            </h1>
                            <p style="margin: 5px 0 0 0; font-size: 12px; font-weight: 700; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.85); text-transform: uppercase;">
                                Verificación de Correo Electrónico
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 35px 30px; background-color: #FFFFFF;">
                            <h2 style="margin: 0 0 10px 0; color: #0F172A; font-size: 20px; font-weight: 700;">
                                ¡Hola, {{ $nombreCompleto }}!
                            </h2>
                            <p style="margin: 0 0 22px 0; color: #475569; font-size: 15px; line-height: 1.6;">
                                Para activar tu cuenta en la plataforma del <strong>Gimnasio D.U.B.S. UAGRM</strong>, ingresa el siguiente código de verificación de 6 dígitos en la ventana de registro:
                            </p>

                            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 24px 0;">
                                <tr>
                                    <td align="center" style="background-color: #F8FAFC; border: 2px dashed #003B70; border-radius: 12px; padding: 22px 16px;">
                                        <span style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #990000; font-family: 'Courier New', monospace;">
                                            {{ $otp }}
                                        </span>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0 0 14px 0; color: #475569; font-size: 14px; line-height: 1.6;">
                                Este código tiene una vigencia de <strong>{{ $expiresInMinutes }} minutos</strong>. Una vez vencido, podrás solicitar uno nuevo desde el modal de verificación.
                            </p>

                            <p style="margin: 0; color: #64748B; font-size: 13px; line-height: 1.5;">
                                Si no solicitaste este registro con el correo <strong>{{ $email }}</strong>, puedes ignorar este mensaje.
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td align="center" style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 22px 20px; text-align: center; color: #64748B; font-size: 12px; line-height: 1.5;">
                            <p style="margin: 0 0 4px 0; font-weight: 700; color: #003B70;">
                                Dirección Universitaria de Bienestar Social (D.U.B.S.)
                            </p>
                            <p style="margin: 0;">
                                Universidad Autónoma Gabriel René Moreno • Santa Cruz, Bolivia
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

