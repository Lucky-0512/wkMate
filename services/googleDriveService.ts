
import { GeneratedOutput } from "../types";

const SCOPES = 'https://www.googleapis.com/auth/drive.file';

/**
 * DEVELOPER INSTRUCTIONS:
 * 1. Go to https://console.cloud.google.com/
 * 2. Enable "Google Drive API".
 * 3. Create an "OAuth 2.0 Client ID" (Type: Web Application).
 * 4. IMPORTANT: Add your app's CURRENT origin to "Authorized JavaScript Origins".
 *    Example: https://your-app-id.example.com (NO trailing slash)
 * 5. LEAVE "Authorized redirect URIs" EMPTY.
 */
const DEVELOPER_CLIENT_ID = '290959157125-fkga3bofisv162s8ar8h9g19ljjebvlv.apps.googleusercontent.com'; 

export class GoogleDriveService {
  private tokenClient: any = null;
  private accessToken: string | null = null;
  private isInitializing: boolean = false;

  constructor() {
    this.tryInitGsi();
  }

  private tryInitGsi() {
    if (this.isInitializing) return;
    this.isInitializing = true;

    const checkGsi = () => {
      if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2) {
        try {
          this.tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
            client_id: DEVELOPER_CLIENT_ID,
            scope: SCOPES,
            callback: (response: any) => {
              if (response.error) {
                console.error("OAuth Callback Error:", response);
                return;
              }
              this.accessToken = response.access_token;
            },
          });
          console.log("wkMate: Google Identity Services Initialized.");
        } catch (e) {
          console.error("wkMate: GSI Init Exception:", e);
        } finally {
          this.isInitializing = false;
        }
      } else {
        // Retry in 500ms if script not loaded yet
        setTimeout(checkGsi, 500);
      }
    };

    checkGsi();
  }

  public isConfigured(): boolean {
    const cid = DEVELOPER_CLIENT_ID as string;
    return cid !== '1234567890-example.apps.googleusercontent.com' && cid.length > 20;
  }

  private async requestToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (this.accessToken) return resolve(this.accessToken);

      if (!this.tokenClient) {
        this.tryInitGsi();
        // Give it a moment to try init if it was missing
        setTimeout(() => {
          if (!this.tokenClient) {
            return reject(new Error("Google Identity Services not ready. Please refresh the page and ensure your Client ID is a 'Web Application' type in Google Console."));
          }
          this.triggerTokenRequest(resolve, reject);
        }, 1000);
      } else {
        this.triggerTokenRequest(resolve, reject);
      }
    });
  }

  private triggerTokenRequest(resolve: any, reject: any) {
    this.tokenClient.callback = (response: any) => {
      if (response.error !== undefined) {
        const msg = response.error_description || response.error;
        console.error("Token Request Error:", response);
        const originMsg = window.location.origin;
        return reject(new Error(`Authorization Failed: ${msg}.\n\nREQUIRED FIX: In Google Cloud Console, add "${originMsg}" to "Authorized JavaScript origins" for Client ID ${DEVELOPER_CLIENT_ID}.`));
      }
      this.accessToken = response.access_token;
      resolve(this.accessToken);
    };
    
    // Using prompt: 'select_account' is more reliable for testing
    this.tokenClient.requestAccessToken({ prompt: 'select_account' });
  }

  private convertToDocHtml(result: GeneratedOutput): string {
    const processLatex = (text: string) => {
      return text
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
          const encoded = encodeURIComponent(tex.trim());
          return `<div style="text-align:center;margin:20px 0;"><img src="https://latex.codecogs.com/png.latex?%5Cdpi%7B150%7D%20${encoded}" /></div>`;
        })
        .replace(/\$([\s\S]+?)\$/g, (_, tex) => {
          const encoded = encodeURIComponent(tex.trim());
          return `<img src="https://latex.codecogs.com/png.latex?%5Cdpi%7B120%7D%20${encoded}" />`;
        });
    };

    let questionsHtml = result.questions.map(q => `
      <div style="margin-bottom:30px; page-break-inside: avoid;">
        <p style="font-size: 14pt; font-weight: bold; color: #1e293b;">Question ${q.id}:</p>
        <div style="font-size: 12pt; margin-bottom: 10px; color: #334155;">${processLatex(q.content)}</div>
        ${q.imageUrl ? `<div style="text-align:center;margin:20px;"><img src="${q.imageUrl}" width="450" style="border: 1px solid #e2e8f0; border-radius: 8px;" /></div>` : ''}
      </div>
    `).join('');

    // Fix: Map answers to HTML instead of using non-existent answerKey property
    let answersHtml = result.answers.map(a => `
      <div style="margin-bottom:40px; page-break-inside: avoid;">
        <p style="font-size: 14pt; font-weight: bold; color: #2563eb;">Answer ${a.id}:</p>
        <div style="font-size: 12pt; margin-bottom: 10px; color: #1e293b;">${processLatex(a.finalAnswer)}</div>
        <div style="margin-left: 20px;">
          <p style="font-size: 10pt; font-weight: bold; color: #64748b; text-transform: uppercase;">Step-by-Step Derivation:</p>
          ${a.steps.map((step, idx) => `<div style="margin-bottom:8px;"><strong>${idx + 1}.</strong> ${processLatex(step)}</div>`).join('')}
        </div>
        ${a.imageUrl ? `<div style="text-align:center;margin:20px;"><img src="${a.imageUrl}" width="450" style="border: 1px solid #e2e8f0; border-radius: 8px;" /></div>` : ''}
      </div>
    `).join('');

    return `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica', 'Arial', sans-serif; line-height: 1.6; padding: 50px; color: #1e293b; background-color: #ffffff; }
            h1 { color: #2563eb; border-bottom: 3px solid #eff6ff; padding-bottom: 15px; margin-top: 40px; font-size: 24pt; text-transform: uppercase; letter-spacing: 1px; }
            .synopsis { background: #f8fafc; padding: 25px; border-radius: 12px; margin-bottom: 40px; border: 1px solid #e2e8f0; font-size: 11pt; color: #475569; }
            .footer { margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; font-size: 9pt; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div style="text-align: center; margin-bottom: 40px;">
            <p style="font-size: 10pt; font-weight: bold; color: #2563eb; letter-spacing: 2px;">WKMATE AI GENERATED RESOURCE</p>
          </div>
          <h1>Lecture Synopsis</h1>
          <div class="synopsis">${processLatex(result.synopsis).replace(/\n/g, '<br/>')}</div>
          <br clear="all" style="page-break-before:always" />
          <h1>Practice Worksheet</h1>
          ${questionsHtml}
          <br clear="all" style="page-break-before:always" />
          <h1>Answer Key & Explanations</h1>
          <div style="font-size: 11pt;">${answersHtml}</div>
          <br/>
          <h1>Marking Scheme</h1>
          <div style="background:#f1f5f9; padding: 20px; border-radius: 10px; border: 1px solid #cbd5e1; font-family: monospace;">${result.markingScheme.replace(/\n/g, '<br/>')}</div>
          <div class="footer">Generated via wkMate AI • ${new Date().toLocaleString()}</div>
        </body>
      </html>
    `;
  }

  async uploadToDrive(result: GeneratedOutput): Promise<string> {
    const token = await this.requestToken();
    const title = `wkMate Worksheet - ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
    const htmlContent = this.convertToDocHtml(result);

    const metadata = {
      name: title,
      mimeType: 'application/vnd.google-apps.document',
    };

    const boundary = 'wkMate_boundary_v5';
    const multipartRequestBody =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: text/html\r\n\r\n${htmlContent}\r\n` +
      `--${boundary}--`;

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Failed to communicate with Google Drive.');
    }

    const file = await response.json();

    try {
      // Attempt to make it readable by anyone with the link
      await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}/permissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'writer', type: 'anyone' }),
      });
    } catch (e) {
      console.warn("Auto-share failed, file is private.");
    }

    return file.webViewLink;
  }
}

export const driveService = new GoogleDriveService();
