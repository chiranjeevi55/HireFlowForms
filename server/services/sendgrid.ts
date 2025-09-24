import sgMail from '@sendgrid/mail';
import fs from 'fs';
import path from 'path';

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY || "";

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    content: string;
    filename: string;
    type: string;
    disposition: string;
  }>;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!SENDGRID_API_KEY) {
    console.warn('SendGrid API key not provided, email not sent');
    return false;
  }

  try {
    const mailData: any = {
      to: params.to,
      from: params.from,
      subject: params.subject,
      content: [],
      attachments: params.attachments || []
    };

    if (params.text) {
      mailData.content.push({
        type: 'text/plain',
        value: params.text
      });
    }

    if (params.html) {
      mailData.content.push({
        type: 'text/html',
        value: params.html
      });
    }

    await sgMail.send(mailData);
    console.log('Email sent successfully to:', params.to);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function sendApplicationNotification(
  applicantData: any,
  resumePath?: string
): Promise<boolean> {
  const attachments = [];
  
  if (resumePath && fs.existsSync(resumePath)) {
    const fileContent = fs.readFileSync(resumePath);
    const base64Content = fileContent.toString('base64');
    const filename = path.basename(resumePath);
    
    attachments.push({
      content: base64Content,
      filename: filename,
      type: 'application/pdf',
      disposition: 'attachment'
    });
  }

  const techStackArray = JSON.parse(applicantData.techStack || '[]');
  
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #3b82f6;">New Job Application Received</h2>
      
      <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #1e40af;">Applicant Information</h3>
        
        <table style="width: 100%; border-collapse: collapse;">
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Full Name:</td>
            <td style="padding: 8px 0;">${applicantData.fullName}</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Email:</td>
            <td style="padding: 8px 0;">${applicantData.email}</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Phone:</td>
            <td style="padding: 8px 0;">${applicantData.phone}</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Location:</td>
            <td style="padding: 8px 0;">${applicantData.city}, ${applicantData.country}</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Experience:</td>
            <td style="padding: 8px 0;">${applicantData.experienceYears}</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Tech Stack:</td>
            <td style="padding: 8px 0;">${techStackArray.join(', ')}</td>
          </tr>
          ${applicantData.degree ? `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Education:</td>
            <td style="padding: 8px 0;">${applicantData.degree}${applicantData.university ? ` from ${applicantData.university}` : ''}${applicantData.graduationYear ? ` (${applicantData.graduationYear})` : ''}</td>
          </tr>
          ` : ''}
          ${applicantData.portfolioUrl ? `
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Portfolio:</td>
            <td style="padding: 8px 0;"><a href="${applicantData.portfolioUrl}" style="color: #3b82f6;">${applicantData.portfolioUrl}</a></td>
          </tr>
          ` : ''}
        </table>
      </div>
      
      <p style="color: #64748b; font-size: 14px;">
        This application was submitted through the TalentFlow recruiting platform.
        ${resumePath ? 'The resume is attached to this email.' : 'No resume was uploaded.'}
      </p>
    </div>
  `;

  return await sendEmail({
    to: 'ckothakapu@sageitinc.com',
    from: process.env.SENDGRID_FROM_EMAIL || 'noreply@talentflow.com',
    subject: `New Application: ${applicantData.fullName} - ${techStackArray.slice(0, 3).join(', ')}`,
    html: htmlContent,
    attachments
  });
}
