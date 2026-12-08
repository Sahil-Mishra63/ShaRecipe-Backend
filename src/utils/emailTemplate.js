
export const passwordResetEmail = (name, resetUrl) => {
  const safeName = String(name || 'there')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  return `
    <!DOCTYPE html>
    <html>
      <body style="margin:0;padding:30px;background:#f5f5f5;font-family:Arial,sans-serif;">
        <div style="max-width:550px;margin:auto;background:white;padding:35px;border-radius:12px;">
          <h1 style="color:#e85d75;text-align:center;">SHARECIPE</h1>

          <h2>Hello ${safeName}!</h2>

          <p>We received a request to reset your SHARECIPE account password.</p>

          <p>Click the button below to create a new password.</p>

          <div style="text-align:center;margin:30px 0;">
            <a href="${resetUrl}"
               style="background:#e85d75;color:white;padding:14px 28px;
                      text-decoration:none;border-radius:8px;display:inline-block;">
              Reset Password
            </a>
          </div>

          <p>This link will expire in 15 minutes and can only be used once.</p>

          <p>If you did not request a password reset, you can safely ignore this email.</p>

          <hr style="border:none;border-top:1px solid #eee;margin:25px 0;">

          <p style="font-size:12px;color:#888;text-align:center;">
            SHARECIPE – Discover, Create & Share Recipes
          </p>
        </div>
      </body>
    </html>
  `;
};
