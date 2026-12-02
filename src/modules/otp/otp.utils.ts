import { randomInt } from 'node:crypto';
import bcrypt from 'bcrypt';
import type { OtpType } from 'generated/prisma/client';

export const OTP_EXPIRES_MINUTES = 15;

export function generateOtpCode(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashOtpCode(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export function getOtpExpiry(): Date {
  return new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);
}

const otpActions: Record<OtpType, string> = {
  EMAIL_VERIFICATION: 'تأكيد البريد الإلكتروني',
  PASSWORD_RESET: 'إعادة تعيين كلمة المرور',
};

export function getOtpSubject(type: OtpType): string {
  return `يقين - ${otpActions[type]}`;
}

export function getOtpEmailBody(type: OtpType, code: string): string {
  const action = otpActions[type];

  return `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>

      <body style="
        margin: 0;
        padding: 0;
        background-color: #f9fafb;
        font-family: Arial, Tahoma, sans-serif;
        direction: rtl;
      ">
        <div style="
          max-width: 500px;
          margin: 30px auto;
          padding: 30px;
          background-color: #ffffff;
          border-radius: 12px;
          text-align: right;
        ">
          <h2 style="
            margin: 0 0 25px;
            color: #111827;
            text-align: center;
          ">
            يقين
          </h2>

          <p style="
            font-size: 16px;
            color: #374151;
            line-height: 1.8;
          ">
            مرحباً،
          </p>

          <p style="
            font-size: 16px;
            color: #374151;
            line-height: 1.8;
          ">
            رمز التحقق الخاص بك من أجل ${action} هو:
          </p>

          <div dir="ltr" style="
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 8px;
            padding: 20px;
            margin: 25px 0;
            background-color: #f3f4f6;
            color: #111827;
            text-align: center;
            border-radius: 8px;
          ">
            ${code}
          </div>

          <p style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.8;
          ">
            تنتهي صلاحية هذا الرمز خلال ${OTP_EXPIRES_MINUTES} دقيقة.
          </p>

          <p style="
            font-size: 13px;
            color: #9ca3af;
            line-height: 1.8;
          ">
            إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة.
          </p>

          <hr style="
            border: none;
            border-top: 1px solid #e5e7eb;
            margin: 25px 0;
          " />

          <p style="
            margin: 0;
            font-size: 12px;
            color: #9ca3af;
            text-align: center;
          ">
            © ${new Date().getFullYear()} يقين - جميع الحقوق محفوظة
          </p>
        </div>
      </body>
    </html>
  `;
}