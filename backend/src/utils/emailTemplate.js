export function getEmailTemplate(title, message, code, minutes) {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #0ea5e9, #10b981); padding: 30px 20px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 28px; font-weight: bold; letter-spacing: 1px; }
    .content { padding: 40px 30px; color: #334155; line-height: 1.6; }
    .content h2 { color: #0f172a; font-size: 22px; margin-top: 0; }
    .code-box { background-color: #f8fafc; border: 2px dashed #94a3b8; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0; font-size: 36px; font-weight: bold; color: #0ea5e9; letter-spacing: 6px; }
    .footer { background-color: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; border-top: 1px solid #e2e8f0; }
    .footer p { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>CancerCare</h1>
    </div>
    <div class="content">
      <h2>${title}</h2>
      <p>Bonjour,</p>
      <p>${message}</p>
      <div class="code-box">${code}</div>
      <p>Ce code est valide pendant <strong>${minutes} minutes</strong>.</p>
      <p style="color: #64748b; font-size: 14px; margin-top: 30px;">Si vous n'avez pas fait cette demande, vous pouvez ignorer cet e-mail en toute sécurité.</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} CancerCare. Tous droits réservés.</p>
      <p>Cet e-mail est généré automatiquement, merci de ne pas y répondre.</p>
    </div>
  </div>
</body>
</html>
  `;
}
