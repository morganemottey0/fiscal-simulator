import { Injectable } from '@nestjs/common';

@Injectable()
export class PdfService {
  async generateSimulationPdf(simulation: any, user: any): Promise<Buffer> {
    // Dynamic import de puppeteer pour éviter les erreurs au démarrage
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    const html = this.buildHtmlTemplate(simulation, user);
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
    });

    await browser.close();
    return Buffer.from(pdfBuffer);
  }

  private buildHtmlTemplate(simulation: any, user: any): string {
    const inputs = simulation.inputs as any;
    const results = simulation.results as any[];
    const date = new Date(simulation.createdAt).toLocaleDateString('fr-FR');

    const bestResult = results.find((r: any) => r.status === simulation.bestStatus);
    const maxNet = Math.max(...results.map((r: any) => r.netMonthly));

    const statusLabels: Record<string, string> = {
      MICRO: 'Micro-entreprise',
      EI: 'EI au réel',
      EURL: 'EURL (IS)',
      SASU: 'SASU',
      PORTAGE: 'Portage salarial',
      SALARIE: 'Salarié CDI',
      SARL: 'SARL (gérant maj.)',
    };

    const maritalLabels: Record<string, string> = {
      SINGLE: 'Célibataire',
      MARRIED: 'Marié(e)',
      PACS: 'Pacsé(e)',
      DIVORCED: 'Divorcé(e)',
    };

    const activityLabels: Record<string, string> = {
      ACHAT_REVENTE: 'Achat-Revente',
      SERVICE_BIC: 'Services (BIC)',
      SERVICE_BNC: 'Services (BNC)',
    };

    const protectionLabels: Record<string, string> = {
      LOW: 'Faible',
      MEDIUM: 'Moyenne',
      HIGH: 'Élevée',
    };

    const complexityLabels: Record<string, string> = {
      VERY_SIMPLE: 'Très simple',
      SIMPLE: 'Simple',
      COMPLEX: 'Complexe',
    };

    const fmt = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
    const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

    const barsHtml = results
      .sort((a: any, b: any) => b.netMonthly - a.netMonthly)
      .map((r: any) => {
        const barWidth = maxNet > 0 ? (r.netMonthly / maxNet) * 100 : 0;
        const isBest = r.status === simulation.bestStatus;
        return `
        <tr style="${isBest ? 'background: #f0fdf4;' : ''}">
          <td style="padding: 8px; font-weight: ${isBest ? 'bold' : 'normal'}; color: ${isBest ? '#16a34a' : '#374151'};">
            ${isBest ? '★ ' : ''}${r.statusLabel}
          </td>
          <td style="padding: 8px; text-align: right;">${fmt(r.netMonthly)}/mois</td>
          <td style="padding: 8px; text-align: right;">${pct(r.globalChargeRate)}</td>
          <td style="padding: 8px;">
            <div style="background: #e5e7eb; border-radius: 4px; height: 16px; width: 200px;">
              <div style="background: ${isBest ? '#16a34a' : '#3b82f6'}; height: 100%; width: ${barWidth.toFixed(1)}%; border-radius: 4px;"></div>
            </div>
          </td>
        </tr>`;
      }).join('');

    const detailRows = bestResult ? [
      ['CA / Revenu brut', fmt(bestResult.grossRevenue)],
      ['Charges sociales', `-${fmt(bestResult.socialCharges)}`],
      ['Revenu imposable', fmt(bestResult.taxableIncome)],
      ['Impôt sur le revenu (+ IS/flat tax)', `-${fmt(bestResult.incomeTax)}`],
      ['Revenu net annuel', fmt(bestResult.netAnnual)],
      ['Revenu net mensuel', fmt(bestResult.netMonthly)],
      ['Taux d\'imposition effectif', pct(bestResult.effectiveTaxRate)],
      ['Taux de charges global', pct(bestResult.globalChargeRate)],
    ].map(([label, value]) => `
      <tr>
        <td style="padding: 8px; color: #6b7280; border-bottom: 1px solid #f3f4f6;">${label}</td>
        <td style="padding: 8px; font-weight: bold; text-align: right; border-bottom: 1px solid #f3f4f6;">${value}</td>
      </tr>`).join('') : '';

    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1f2937; font-size: 13px; }
    .header { background: linear-gradient(135deg, #1e40af, #3b82f6); color: white; padding: 24px; margin-bottom: 24px; }
    .header h1 { font-size: 22px; font-weight: bold; }
    .header p { opacity: 0.85; margin-top: 4px; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 14px; font-weight: bold; color: #1e40af; border-bottom: 2px solid #3b82f6; padding-bottom: 6px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; }
    .params-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .param-item { background: #f9fafb; padding: 8px; border-radius: 6px; }
    .param-label { color: #6b7280; font-size: 11px; }
    .param-value { font-weight: bold; color: #111827; }
    .best-box { background: #f0fdf4; border: 2px solid #16a34a; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
    .best-box h3 { color: #16a34a; font-size: 16px; }
    .best-box .amount { font-size: 28px; font-weight: bold; color: #16a34a; }
    .warning { background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; margin-top: 24px; font-size: 11px; color: #92400e; }
    .footer { text-align: center; color: #9ca3af; font-size: 10px; margin-top: 24px; border-top: 1px solid #e5e7eb; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Simulation Fiscale — ${simulation.name}</h1>
    <p>Généré le ${date} pour ${user.firstName} ${user.lastName} (${user.email})</p>
  </div>

  <div class="section">
    <div class="section-title">Paramètres de la simulation</div>
    <div class="params-grid">
      <div class="param-item">
        <div class="param-label">CA / Revenu brut annuel</div>
        <div class="param-value">${fmt(inputs.annualRevenue)}</div>
      </div>
      <div class="param-item">
        <div class="param-label">Type d'activité</div>
        <div class="param-value">${activityLabels[inputs.activityType] || inputs.activityType}</div>
      </div>
      <div class="param-item">
        <div class="param-label">Situation familiale</div>
        <div class="param-value">${maritalLabels[inputs.maritalStatus] || inputs.maritalStatus}</div>
      </div>
      <div class="param-item">
        <div class="param-label">Enfants à charge</div>
        <div class="param-value">${inputs.children}</div>
      </div>
      <div class="param-item">
        <div class="param-label">Revenus autres membres du foyer</div>
        <div class="param-value">${fmt(inputs.otherHouseholdIncome || 0)}</div>
      </div>
      <div class="param-item">
        <div class="param-label">Charges réelles déductibles</div>
        <div class="param-value">${fmt(inputs.realExpenses || 0)}</div>
      </div>
    </div>
  </div>

  ${bestResult ? `
  <div class="best-box">
    <h3>★ Statut le plus avantageux : ${bestResult.statusLabel}</h3>
    <div class="amount">${fmt(bestResult.netMonthly)}/mois</div>
    <div style="color: #166534; margin-top: 4px;">${fmt(bestResult.netAnnual)}/an — Taux de charges global : ${pct(bestResult.globalChargeRate)}</div>
  </div>` : ''}

  <div class="section">
    <div class="section-title">Comparaison de tous les statuts</div>
    <table>
      <thead>
        <tr style="background: #f3f4f6;">
          <th style="padding: 8px; text-align: left;">Statut</th>
          <th style="padding: 8px; text-align: right;">Net mensuel</th>
          <th style="padding: 8px; text-align: right;">Taux global</th>
          <th style="padding: 8px;">Comparatif</th>
        </tr>
      </thead>
      <tbody>${barsHtml}</tbody>
    </table>
  </div>

  ${bestResult ? `
  <div class="section">
    <div class="section-title">Détail — ${bestResult.statusLabel}</div>
    <table>
      <tbody>
        ${detailRows}
        <tr>
          <td style="padding: 8px; color: #6b7280;">Protection sociale</td>
          <td style="padding: 8px; font-weight: bold; text-align: right;">${protectionLabels[bestResult.socialProtectionLevel]}</td>
        </tr>
        <tr>
          <td style="padding: 8px; color: #6b7280;">Complexité administrative</td>
          <td style="padding: 8px; font-weight: bold; text-align: right;">${complexityLabels[bestResult.adminComplexity]}</td>
        </tr>
      </tbody>
    </table>
  </div>` : ''}

  <div class="warning">
    ⚠️ <strong>Avertissement légal :</strong> Ces simulations sont indicatives et basées sur les barèmes 2024.
    Elles ne constituent pas un conseil fiscal ou juridique. Les calculs sont des estimations simplifiées.
    Consultez un expert-comptable ou un conseiller fiscal pour une analyse personnalisée.
  </div>

  <div class="footer">
    Généré par Simulateur Fiscal FR · ${new Date().toLocaleDateString('fr-FR')} · Simulation indicative 2024
  </div>
</body>
</html>`;
  }
}
