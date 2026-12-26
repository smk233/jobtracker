export function createMailer(env = process.env) {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.MAIL_FROM) return null;
  let transportPromise;
  return {
    async sendPasswordReset({ to, url }) {
      transportPromise ||= import('nodemailer').then(({ default: nodemailer }) => nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT),
        secure: env.SMTP_SECURE === 'true',
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
      }));
      const transport = await transportPromise;
      return transport.sendMail({ from: env.MAIL_FROM, to, subject: 'Reset your JobTrack password', text: `Use this link to reset your JobTrack password. It expires in one hour: ${url}` });
    }
  };
}
