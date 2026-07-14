import nodemailer from 'nodemailer';

// SMTP transport. Defaults target a local Mailpit instance (localhost:1025),
// so password-reset emails are captured in Mailpit's UI (localhost:8025) in dev
// with no external provider. Swap the env vars for a real provider in prod.
const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: Number(process.env.SMTP_PORT || 1025),
    secure: process.env.SMTP_SECURE === 'true',
    auth: (process.env.SMTP_USER || process.env.SMTP_PASS)
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined
});

const MAIL_FROM = process.env.MAIL_FROM || 'UniCycle <no-reply@unicycle.local>';

export const smtpMailer = {
    async sendPasswordResetEmail(to, resetUrl) {
        await transport.sendMail({
            from: MAIL_FROM,
            to,
            subject: 'Reset your UniCycle password',
            text: [
                'We received a request to reset your UniCycle password.',
                '',
                'Reset it here (this link expires in 1 hour):',
                resetUrl,
                '',
                'If you did not request this, you can safely ignore this email.'
            ].join('\n'),
            html: `
                <p>We received a request to reset your UniCycle password.</p>
                <p><a href="${resetUrl}">Reset your password</a> &mdash; this link expires in 1 hour.</p>
                <p style="color:#6b7280;font-size:13px">If you did not request this, you can safely ignore this email.</p>
            `
        });
    },

    async sendTrustSupportEmail(to, actionUrl) {
        await transport.sendMail({
            from: MAIL_FROM,
            to,
            subject: 'Update to your UniCycle Trust & Support activity',
            text: [
                'There is an update to your UniCycle Trust & Support activity.',
                '',
                'Sign in to view the update securely:',
                actionUrl,
                '',
                'For privacy, this email does not include case details or evidence.'
            ].join('\n'),
            html: `
                <p>There is an update to your UniCycle Trust &amp; Support activity.</p>
                <p><a href="${actionUrl}">Sign in to view the update securely</a>.</p>
                <p style="color:#6b7280;font-size:13px">For privacy, this email does not include case details or evidence.</p>
            `
        });
    }
};
