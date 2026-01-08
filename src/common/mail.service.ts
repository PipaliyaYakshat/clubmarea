import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      pool: true,
      auth: {
        user: 'pipaliyayakshat@gmail.com',
        pass: 'ytjx exfu jnny ouyp',
      },
    });
  }

  async sendOtpEmail(to: string, username: string, otp: number) {
    const mailOptions = {
      from: 'pipaliyayakshat@gmail.com',
      to,
      subject: 'Your One-Time Password (OTP) for Password Reset',
      text: `Dear ${username},

We received a request to reset your password. Please use the following One-Time Password (OTP) to proceed:

OTP: ${otp}

This OTP is valid for 2 minutes. For security reasons, do not share this code with anyone.

If you did not request this password reset, please contact our support team immediately at support@example.com.

Best regards,
Your Company Team`,
    };

    try {
      return await this.transporter.sendMail(mailOptions);
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
