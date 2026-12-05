/**
 * lib/email/templates.ts
 * Typed HTML template functions for every email type sent by Lux.
 * Each function returns a plain HTML string ready to pass to Resend.
 */

// ── Shared config (read at module init; safe because this runs server-side) ──
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@dtailwash.com';
const SUPPORT_PHONE = process.env.SUPPORT_PHONE || '(305) 988-4449';
const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

// ── Shared base layout ────────────────────────────────────────────────────────

/**
 * Wraps content in a consistent Lux shell (base styles + footer).
 * headerGradient / headerText are customised per email type.
 */
function baseLayout(opts: {
  headerGradient: string;
  headerText: string;
  body: string;
  footerLine?: string;
}): string {
  const footer = opts.footerLine ?? 'Lux Auto Detail Services';
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <style>
      body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px;}
      .hd{background:${opts.headerGradient};color:white;padding:30px;border-radius:10px 10px 0 0;text-align:center;}
      .hd h1{margin:0;font-size:24px;}
      .bd{background:#ffffff;padding:30px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 10px 10px;}
      .ft{text-align:center;color:#6b7280;font-size:14px;margin-top:30px;padding-top:20px;border-top:1px solid #e5e7eb;}
      .detail-box{background:#f9fafb;border-left:4px solid #667eea;padding:20px;margin:20px 0;border-radius:4px;}
      .detail-row{display:flex;justify-content:space-between;margin:10px 0;}
      .lbl{font-weight:600;color:#6b7280;}
      .val{color:#111827;}
      .btn{display:inline-block;padding:12px 30px;text-decoration:none;border-radius:6px;font-weight:600;margin:20px 0;}
      .highlight{background:#fef3c7;padding:2px 6px;border-radius:3px;}
    </style>
  </head>
  <body>
    <div class="hd"><h1>${opts.headerText}</h1></div>
    <div class="bd">${opts.body}</div>
    <div class="ft">
      <p>${footer}</p>
      <p>Questions? <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
    </div>
  </body>
</html>`;
}

/**
 * Booking dates are stored as plain YYYY-MM-DD. new Date('2026-10-14') means midnight UTC,
 * which is still October 13 in New York, so the email said "Tuesday" for a Wednesday job.
 * Anchoring a date-only value at noon UTC keeps it on the same calendar day in Eastern time.
 */
function noonUtc(date: string): string {
  return date.length === 10 ? `${date}T12:00:00Z` : date;
}

/** "14:00" -> "2:00 PM". Plain arithmetic, so it never depends on the server's time zone. */
function fmtLocation(l: { address: string; city: string; state: string; zipCode: string }): string {
  // Addresses from the map search already include city, state and ZIP: don't repeat them.
  if (l.zipCode && l.address && l.address.includes(l.zipCode)) return l.address;
  return `${l.address}, ${l.city}, ${l.state} ${l.zipCode}`;
}

function fmtTime(value: string, isEs = false): string {
  const raw = (value ?? '').trim();
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = parseInt(m[1], 10);
    return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
  }
  const legacy: Record<string, { en: string; es: string }> = {
    morning: { en: 'Morning', es: 'Mañana' },
    afternoon: { en: 'Afternoon', es: 'Tarde' },
    evening: { en: 'Evening', es: 'Noche' },
  };
  return legacy[raw.toLowerCase()]?.[isEs ? 'es' : 'en'] ?? raw;
}

function fmtDate(date: string, locale = 'en-US'): string {
  return new Date(noonUtc(date)).toLocaleDateString(locale, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    timeZone: 'America/New_York',
  });
}

// ── Data types (re-exported for use in sender.ts) ─────────────────────────────

export interface BookingEmailData {
  id: number | string;
  confirmationCode: string;
  scheduledDate: string;
  scheduledTime: string;
  totalAmount: number;
  paymentStatus: string;
  completedAt?: string;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  service: { name: string };
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  vehicle?: {
    make?: string;
    model?: string;
    year?: string;
    color?: string;
    bodyStyle?: string;
  };
  contractor?: {
    firstName: string;
    lastName: string;
    rating?: number;
    completedJobs?: number;
    profilePhoto?: unknown;
  };
  beforePhotos?: unknown[];
  afterPhotos?: unknown[];
  notes?: string;
  paymentIntentId?: string;
  locale?: 'en' | 'es';
}

export interface ApprovalReminderData {
  id: number | string;
  confirmationCode: string;
  service: { name: string };
  customer: { email: string; firstName: string };
  locale?: 'en' | 'es';
}

export interface PayoutEmailData {
  contractorName: string;
  contractorEmail: string;
  periodStart: string;
  periodEnd: string;
  totalBookings: number;
  grossAmount: number;
  platformFee: number;
  contractorAmount: number;
  paymentMethod: 'ach' | 'zelle' | 'check' | 'cash';
  notes: string | null;
  locale?: 'en' | 'es';
}

export interface ContractorApplicationData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  businessName: string;
  serviceZipCodes: string[];
  serviceTypeNames?: string[];   // human-readable names of selected services
  documentsCount: number;
}

// ── Template functions ────────────────────────────────────────────────────────

export function bookingConfirmationTemplate(booking: BookingEmailData): string {
  const { customer, service, location } = booking;
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const vehicleRow =
    booking.vehicle && (booking.vehicle.make || booking.vehicle.model)
      ? `<div class="detail-row"><span class="lbl">${isEs ? 'Vehículo' : 'Vehicle'}:</span><span class="val">${booking.vehicle.year ?? ''} ${booking.vehicle.make ?? ''} ${booking.vehicle.model ?? ''} - ${booking.vehicle.color ?? ''}</span></div>`
      : '';

  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${customer.firstName},</p>
    <p>${isEs
      ? '¡Buenas noticias! Tu cita de detallado ha sido confirmada. ¡Estamos listos para dejar tu vehículo impecable!'
      : "Great news! Your detailing appointment has been confirmed. We can't wait to make your vehicle shine!"}</p>
    <div class="detail-box">
      <h3 style="margin-top:0;color:#667eea;">${isEs ? 'Detalles de la Reserva' : 'Booking Details'}</h3>
      <div class="detail-row"><span class="lbl">${isEs ? 'Código de Confirmación' : 'Confirmation Code'}:</span><span class="val"><strong>${booking.confirmationCode}</strong></span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Servicio' : 'Service'}:</span><span class="val">${service.name}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Fecha' : 'Date'}:</span><span class="val">${fmtDate(booking.scheduledDate, isEs ? 'es-US' : 'en-US')}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Hora' : 'Time'}:</span><span class="val">${fmtTime(booking.scheduledTime, isEs)}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Ubicación' : 'Location'}:</span><span class="val">${fmtLocation(location)}</span></div>
      ${vehicleRow}
      <div class="detail-row"><span class="lbl">${isEs ? 'Monto Total' : 'Total Amount'}:</span><span class="val"><strong>$${booking.totalAmount.toFixed(2)}</strong></span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Estado del Pago' : 'Payment Status'}:</span><span class="val"><span class="highlight">${isEs ? 'Autorizado (se cobra al completar el servicio)' : 'Authorized (charged when service complete)'}</span></span></div>
    </div>
    <h3>${isEs ? '¿Qué sigue?' : "What's Next?"}</h3>
    <ul>
      <li>${isEs ? 'Estamos asignando a alguien de nuestro equipo a tu cita' : "We're assigning someone from our team to your appointment"}</li>
      <li>${isEs ? 'Te enviaremos un correo en cuanto un detallador acepte tu cita' : "We'll email you as soon as a detailer accepts your appointment"}</li>
      <li>${isEs ? 'Nuestro equipo llegará a la hora programada' : 'Our team will arrive at the scheduled time'}</li>
    </ul>
    <p style="margin-top:30px;"><a href="${APP_URL}/${locale}/booking/${booking.id}/track" class="btn" style="background:#667eea;color:white;">${isEs ? 'Ver Detalles de la Reserva' : 'View Booking Details'}</a></p>
    <p style="color:#6b7280;font-size:14px;margin-top:30px;">${isEs
      ? `¿Necesitas hacer cambios? Responde a este correo o llámanos al ${SUPPORT_PHONE}`
      : `Need to make changes? Reply to this email or call us at ${SUPPORT_PHONE}`}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)',
    headerText: isEs ? '🚗 ¡Reserva Confirmada!' : '🚗 Booking Confirmed!',
    body,
    footerLine: isEs ? 'Gracias por elegir Lux' : 'Thank you for choosing Lux',
  });
}

/** "1-STEP CAR POLISH" -> "1-Step Car Polish". Names that already have lowercase letters are left alone. */
export function prettyServiceName(name: string): string {
  const n = (name ?? '').trim();
  if (!n || n !== n.toUpperCase()) return n;
  return n.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** "large_suv" -> "Large SUV". Same names the technician dashboard shows. */
function vehicleStyleLabel(raw?: string): string {
  const key = (raw ?? '').trim().toLowerCase();
  if (!key) return '';
  const names: Record<string, string> = { sedan: 'Sedan', suv: 'SUV', large_suv: 'Large SUV', pickup: 'Truck', truck: 'Truck', minivan: 'Minivan' };
  return names[key] ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function newJobContractorTemplate(booking: BookingEmailData): string {
  const { service, location } = booking;
  const vehicleStyle = vehicleStyleLabel(booking.vehicle?.bodyStyle);
  const row = (label: string, value: string, last = false) =>
    `<tr>
        <td style="padding:12px 0;${last ? '' : 'border-bottom:1px solid #a7f3d0;'}width:34%;font-size:16px;font-weight:700;color:#047857;">${label}</td>
        <td style="padding:12px 0;${last ? '' : 'border-bottom:1px solid #a7f3d0;'}font-size:17px;font-weight:700;color:#111827;">${value}</td>
      </tr>`;
  const body = `
    <p style="font-size:18px;font-weight:700;color:#111827;">A new job is available in your area. Log in to your dashboard to review and accept it.</p>
    <div style="background:#f0fdf4;border:2px solid #10b981;padding:8px 20px;margin:20px 0;border-radius:8px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        ${row('Service', prettyServiceName(service.name))}
        ${vehicleStyle ? row('Vehicle type', vehicleStyle) : ''}
        ${row('Date', fmtDate(booking.scheduledDate))}
        ${row('Time', fmtTime(booking.scheduledTime))}
        ${row('Area', [location.city, location.zipCode].filter(Boolean).join(', '), true)}
      </table>
    </div>
    <p style="font-size:16px;color:#111827;">Full address and details appear after you accept.</p>
    <p style="margin-top:30px;text-align:center;"><a href="${APP_URL}/en/contractor/dashboard" class="btn" style="background:#10b981;color:white;font-size:17px;">View &amp; accept job</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)',
    headerText: '🔔 New Job Available!',
    body,
    footerLine: 'Lux - Contractor Portal',
  });
}

export function paymentReceiptTemplate(booking: BookingEmailData): string {
  const { customer, service, contractor } = booking;
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const contractorName = contractor
    ? [contractor.firstName, contractor.lastName].filter(Boolean).join(' ').trim() || (isEs ? 'Tu Detallador' : 'Your Detailer')
    : (isEs ? 'Tu Detallador' : 'Your Detailer');

  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${customer.firstName},</p>
    <p>${isEs
      ? '¡Gracias por elegir Lux! Aquí tienes tu recibo del servicio.'
      : "Thank you for choosing Lux! Here's your receipt for the service."}</p>
    <div style="background:#f9fafb;border:2px solid #3b82f6;padding:20px;margin:20px 0;border-radius:8px;">
      <h3 style="margin-top:0;color:#1e40af;">${isEs ? 'Recibo' : 'Receipt'} #${booking.confirmationCode}</h3>
      <p style="color:#6b7280;font-size:14px;">${isEs ? 'Fecha' : 'Date'}: ${new Date().toLocaleDateString(isEs ? 'es-US' : 'en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'America/New_York'})}</p>
      <p style="color:#6b7280;font-size:14px;">${isEs ? 'Proveedor del Servicio' : 'Service Provider'}: ${contractorName}</p>
      <div style="margin-top:20px;">
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e5e7eb;"><span>${service.name}</span><span>$${booking.totalAmount.toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:15px 0;font-size:18px;font-weight:bold;color:#1e40af;border-top:2px solid #3b82f6;margin-top:10px;"><span>${isEs ? 'Total Cobrado' : 'Total Charged'}</span><span>$${booking.totalAmount.toFixed(2)}</span></div>
      </div>
      ${booking.paymentIntentId ? `<p style="color:#6b7280;font-size:12px;margin-top:15px;">${isEs ? 'ID de Transacción' : 'Transaction ID'}: ${booking.paymentIntentId}</p>` : ''}
    </div>
    <div style="background:#dbeafe;border-left:4px solid #3b82f6;padding:15px;margin:20px 0;">
      <h3 style="margin:0 0 10px 0;color:#1e40af;">${isEs ? '¿Te encantaron los resultados?' : 'Love your results?'} 🌟</h3>
      <p style="margin:0;"><a href="${APP_URL}/${locale}/booking/${booking.id}/review" class="btn" style="background:#3b82f6;color:white;">⭐ ${isEs ? 'Califica Tu Servicio' : 'Rate Your Service'}</a></p>
    </div>
    <div style="background:#dbeafe;border-left:4px solid #3b82f6;padding:15px;margin:20px 0;">
      <h3 style="margin:0 0 10px 0;color:#1e40af;">${isEs ? '¡Reserva de Nuevo y Ahorra!' : 'Book Again &amp; Save!'}</h3>
      <p style="margin:0;">${isEs
        ? 'Usa el código <strong>LOYAL10</strong> para 10% de descuento en tu próximo servicio.'
        : 'Use code <strong>LOYAL10</strong> for 10% off your next service.'}</p>
      <p style="margin:10px 0 0 0;"><a href="${APP_URL}/${locale}/booking/select" class="btn" style="background:#3b82f6;color:white;">${isEs ? 'Agendar Otra Cita' : 'Schedule Another Appointment'}</a></p>
    </div>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#3b82f6 0%,#2563eb 100%)',
    headerText: isEs ? '💳 Recibo de Pago' : '💳 Payment Receipt',
    body,
    footerLine: isEs ? '¡Gracias por tu preferencia!' : 'Thank you for your business!',
  });
}

export function contractorApplicationAdminTemplate(data: ContractorApplicationData): string {
  const servicesHtml = data.serviceTypeNames && data.serviceTypeNames.length > 0
    ? data.serviceTypeNames
        .map((s) => `<span style="display:inline-block;background:#ede9fe;color:#5b21b6;border:1px solid #c4b5fd;padding:3px 10px;border-radius:999px;font-size:13px;margin:2px;">${s}</span>`)
        .join('')
    : '<span style="color:#9ca3af;font-size:13px;">No services selected</span>';

  const body = `
    <p>A new contractor has applied to join the network. <strong>Review their skills in the admin panel.</strong></p>
    <div style="background:#f3f4f6;border:1px solid #d1d5db;padding:20px;margin:20px 0;border-radius:8px;">
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Name:</span> ${data.fullName}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Email:</span> ${data.email}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Phone:</span> ${data.phone}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Address:</span> ${data.address}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Business Name:</span> ${data.businessName || 'N/A'}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Service ZIP Codes:</span> ${data.serviceZipCodes.join(', ')}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Attached Documents:</span> ${data.documentsCount} uploaded</div>
    </div>
    <div style="background:#faf5ff;border:2px solid #8b5cf6;padding:20px;margin:20px 0;border-radius:8px;">
      <p style="margin:0 0 10px 0;font-weight:700;color:#5b21b6;font-size:15px;">⚡ Skills Pending Verification</p>
      <p style="margin:0 0 12px 0;font-size:13px;color:#6b7280;">This contractor selected the following services. Log into the admin panel to verify them before they get job assignments.</p>
      <div style="line-height:2;">${servicesHtml}</div>
    </div>
    <p style="text-align:center;">
      <a href="${APP_URL}/en/admin/contractors" class="btn" style="background:#4f46e5;color:white;">Review in Admin Panel →</a>
    </p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#4f46e5 0%,#4338ca 100%)',
    headerText: 'New Contractor Application 🔔',
    body,
  });
}

export function contractorApplicationReceivedTemplate(data: ContractorApplicationData): string {
  const body = `
    <p>Hi ${data.fullName},</p>
    <p>Thank you for applying to join the <strong>Lux</strong> contractor network!</p>
    <p>We've received your application and our team will review it within <strong>1–3 days</strong>.</p>
    <p>We'll contact you to see photos of your equipment: generator, water, machines and products.</p>
    <div style="background:#f9fafb;border-left:4px solid #D0B078;padding:20px;margin:20px 0;border-radius:4px;">
      <p style="margin:0;font-weight:600;color:#4b5563;">What happens next?</p>
      <ul style="margin:10px 0 0 0;padding-left:20px;color:#4b5563;">
        <li>Our team reviews your documents and information</li>
        <li>You'll receive an approval or follow-up email within 1–3 days</li>
        <li>Once approved, you can set up your payments and start accepting jobs</li>
      </ul>
    </div>
    <p>In the meantime, you can log in to check your application status at <a href="${APP_URL}/en/contractor/pending">${APP_URL}</a>.</p>
    <p>Questions? Reply to this email or contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
    <p>Thanks for joining us!<br/>The Lux Team</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#131835 0%,#1e2a50 100%)',
    headerText: 'Application Received! 🎉',
    body,
    footerLine: 'Lux — Contractor Network',
  });
}

export function welcomeEmailTemplate(user: { name: string }): string {
  const body = `
    <p>Hi ${user.name},</p>
    <p>We're thrilled to have you here!</p>
    <p>Your account is ready. You can sign in and start booking premium auto detailing services.</p>
    <p style="text-align:center;"><a href="${APP_URL}/en/login" class="btn" style="background:#2563eb;color:white;">Sign in to your account</a></p>
    <p>If you have any questions, just reply to this email.</p>
    <p>Happy detailing!<br/>The Lux Team</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#2563eb 0%,#1e40af 100%)',
    headerText: 'Welcome to Lux! 🚗',
    body,
  });
}

export function bookingPendingTemplate(booking: BookingEmailData): string {
  const isEs = (booking.locale || 'en') === 'es';
  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? `Hemos recibido tu solicitud de reserva para un <strong>${booking.service.name}</strong>.`
      : `We've received your booking request for a <strong>${booking.service.name}</strong>.`}</p>
    <p>${isEs
      ? 'Tu reserva está marcada como <strong>Pendiente</strong> mientras procesamos la autorización de pago. Una vez que la retención del pago sea exitosa, recibirás un correo de confirmación con todos los detalles y asignaremos a alguien de nuestro equipo a tu trabajo.'
      : 'Your booking is currently marked as <strong>Pending</strong> while we process the payment authorization. Once the payment hold is successful, you will receive a confirmation email with all the details and we will assign someone from our team to your job.'}</p>
    <p>${isEs ? '¡Gracias por elegir Lux!' : 'Thank you for choosing Lux!'}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#f59e0b 0%,#d97706 100%)',
    headerText: isEs ? 'Reserva Recibida' : 'Booking Received',
    body,
  });
}

export function jobAcceptedTemplate(booking: BookingEmailData): string {
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const contractorName = booking.contractor
    ? [booking.contractor.firstName, booking.contractor.lastName].filter(Boolean).join(' ').trim() ||
      (isEs ? 'Alguien de nuestro equipo' : 'Someone from our team')
    : (isEs ? 'Alguien de nuestro equipo' : 'Someone from our team');
  const { customer, service, location } = booking;
  const vehicleRow =
    booking.vehicle && (booking.vehicle.make || booking.vehicle.model)
      ? `<div class="detail-row"><span class="lbl">${isEs ? 'Vehículo' : 'Vehicle'}:</span><span class="val">${[booking.vehicle.year, booking.vehicle.make, booking.vehicle.model].filter(Boolean).join(' ')}${booking.vehicle.color ? ' - ' + booking.vehicle.color : ''}</span></div>`
      : '';
  const customerName = [customer.firstName, customer.lastName].filter(Boolean).join(' ');
  const phoneRow = customer.phone
    ? `<div class="detail-row"><span class="lbl">${isEs ? 'Teléfono' : 'Phone'}:</span><span class="val">${customer.phone}</span></div>`
    : '';

  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? `¡Buenas noticias! <strong>${contractorName}</strong> ha sido asignado a tu reserva (${booking.confirmationCode}) y llegará a la hora programada.`
      : `Great news! <strong>${contractorName}</strong> has been assigned to your booking (${booking.confirmationCode}) and will be arriving at the scheduled time.`}</p>
    <p>${isEs
      ? 'Si necesitas contactar a nuestro equipo antes de que llegue o hacer cambios a tu cita, visita tu panel de control.'
      : 'If you need to contact our team before they arrive or make any changes to your appointment, please visit your dashboard.'}</p>
    <div class="detail-box">
      <h3 style="margin-top:0;color:#667eea;">${isEs ? 'Detalles de la Reserva' : 'Booking Details'}</h3>
      <div class="detail-row"><span class="lbl">${isEs ? 'Código de Confirmación' : 'Confirmation Code'}:</span><span class="val"><strong>${booking.confirmationCode}</strong></span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Servicio' : 'Service'}:</span><span class="val">${service.name}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Fecha' : 'Date'}:</span><span class="val">${fmtDate(booking.scheduledDate, isEs ? 'es-US' : 'en-US')}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Hora' : 'Time'}:</span><span class="val">${fmtTime(booking.scheduledTime, isEs)}</span></div>
      <div class="detail-row"><span class="lbl">${isEs ? 'Ubicación' : 'Location'}:</span><span class="val">${fmtLocation(location)}</span></div>
      ${vehicleRow}
      ${customerName ? `<div class="detail-row"><span class="lbl">${isEs ? 'Cliente' : 'Customer'}:</span><span class="val">${customerName}</span></div>` : ''}
      ${phoneRow}
      <div class="detail-row"><span class="lbl">${isEs ? 'Monto Total' : 'Total Amount'}:</span><span class="val"><strong>$${booking.totalAmount.toFixed(2)}</strong></span></div>
    </div>
    <p style="margin-top:30px;"><a href="${APP_URL}/${locale}/booking/${booking.id}/track" class="btn" style="background:#10b981;color:white;">${isEs ? 'Ver Detalles de la Reserva' : 'View Booking Details'}</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)',
    headerText: isEs ? '¡Detallador Asignado! ✨' : 'Detailer Assigned! ✨',
    body,
  });
}

/**
 * Sent to the contractor who accepted a job. It must NOT carry the customer's street address
 * or phone number: email can't be taken back, so those stay in the contractor dashboard only.
 * The ZIP code is enough to plan the day.
 */
export function contractorJobConfirmationTemplate(booking: BookingEmailData): string {
  const { service, location, customer } = booking;
  const body = `
    <p><strong>You have successfully accepted this job. Here are the full details:</strong></p>
    <div style="background:#f0fdf4;border:2px solid #10b981;padding:20px;margin:20px 0;border-radius:8px;">
      <h3 style="margin-top:0;color:#065f46;">Job Details</h3>
      <div class="detail-row" style="border-bottom:1px solid #d1fae5;padding:8px 0;"><span style="font-weight:600;color:#065f46;">Confirmation Code:</span><span><strong>${booking.confirmationCode}</strong></span></div>
      <div class="detail-row" style="border-bottom:1px solid #d1fae5;padding:8px 0;"><span style="font-weight:600;color:#065f46;">Service:</span><span>${service.name}</span></div>
      <div class="detail-row" style="border-bottom:1px solid #d1fae5;padding:8px 0;"><span style="font-weight:600;color:#065f46;">Date:</span><span>${fmtDate(booking.scheduledDate)}</span></div>
      <div class="detail-row" style="border-bottom:1px solid #d1fae5;padding:8px 0;"><span style="font-weight:600;color:#065f46;">Time:</span><span>${fmtTime(booking.scheduledTime)}</span></div>
      <div class="detail-row" style="border-bottom:1px solid #d1fae5;padding:8px 0;"><span style="font-weight:600;color:#065f46;">Area:</span><span>ZIP ${location.zipCode}</span></div>
      <div class="detail-row" style="padding:8px 0;"><span style="font-weight:600;color:#065f46;">Customer:</span><span>${customer.firstName} ${customer.lastName}</span></div>
    </div>
    <p style="background:#fffbeb;border:1px solid #fcd34d;padding:12px 16px;border-radius:8px;color:#92400e;">For the customer's privacy, the full address and phone number are only shown in your contractor dashboard: <a href="${APP_URL}/en/contractor/jobs/${booking.id}" style="color:#065f46;font-weight:600;">view this job in your dashboard</a>.</p>
    <h3>Next Steps:</h3>
    <ul>
      <li><a href="${APP_URL}/en/contractor/jobs/${booking.id}" style="color:#065f46;font-weight:600;">Open the job in your dashboard</a> to see the full address and contact details</li>
      <li>Prepare your equipment and supplies</li>
      <li>Arrive on time and provide excellent service!</li>
    </ul>
    <p style="margin-top:30px;text-align:center;"><a href="${APP_URL}/en/contractor/jobs/${booking.id}" class="btn" style="background:#10b981;color:white;">View Job in Dashboard</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)',
    headerText: '✅ Job Confirmed!',
    body,
    footerLine: 'Lux - Contractor Portal',
  });
}

export function jobRejectedAdminTemplate(booking: BookingEmailData): string {
  const body = `
    <p>A contractor has rejected an assigned job. Reassignment may be required.</p>
    <p><strong>Booking Code:</strong> ${booking.confirmationCode}</p>
    <p><strong>Customer:</strong> ${booking.customer.firstName} ${booking.customer.lastName}</p>
    <p><strong>Scheduled:</strong> ${new Date(noonUtc(booking.scheduledDate)).toLocaleDateString('en-US', { timeZone: 'America/New_York' })} at ${fmtTime(booking.scheduledTime)}</p>
    <p style="text-align:center;"><a href="${APP_URL}/en/admin/bookings" class="btn" style="background:#dc2626;color:white;">View Admin Dashboard</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#ef4444 0%,#dc2626 100%)',
    headerText: 'Alert: Job Rejected ⚠️',
    body,
  });
}

export function bookingCancelledTemplate(booking: BookingEmailData): string {
  const isEs = (booking.locale || 'en') === 'es';
  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? `Tu reserva <strong>${booking.confirmationCode}</strong> ha sido cancelada.`
      : `Your booking <strong>${booking.confirmationCode}</strong> has been cancelled.`}</p>
    <p>${isEs
      ? 'Si esto se debió a un fallo en el pago, no se ha realizado ningún cargo a tu tarjeta.'
      : 'If this was due to a payment failure, your card has not been charged.'}</p>
    <p>${isEs
      ? 'Si deseas reprogramar, visita nuestro sitio web para hacer una nueva reserva.'
      : "If you'd like to reschedule, please visit our website to place a new booking."}</p>
    <p>${isEs ? 'Gracias,' : 'Thank you,'}<br/>${isEs ? 'El equipo de Lux' : 'Lux Team'}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#ef4444 0%,#dc2626 100%)',
    headerText: isEs ? 'Reserva Cancelada' : 'Booking Cancelled',
    body,
  });
}

export function jobPendingApprovalTemplate(booking: BookingEmailData): string {
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const body = `
    <p style="font-size:16px;">${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p style="font-size:16px;">${isEs
      ? `¡Nuestro equipo acaba de terminar el servicio de <strong>${booking.service.name}</strong>!`
      : `Our team has just finished the <strong>${booking.service.name}</strong> service!`}</p>
    <div style="background:#f3f4f6;padding:20px;border-radius:8px;margin:20px 0;border:1px solid #e5e7eb;">
      <h3 style="margin-top:0;color:#4b5563;">${isEs ? 'Próximos Pasos:' : 'Next Steps:'}</h3>
      <ol style="margin-bottom:0;">
        <li>${isEs ? 'Sal a tu vehículo e inspecciona el trabajo antes de aprobar.' : 'Please walk out to your vehicle and inspect the work before approving.'}</li>
        <li>${isEs ? 'Asegúrate de que todo esté a tu satisfacción.' : 'Make sure everything is to your satisfaction.'}</li>
        <li>${isEs ? 'Haz clic en el botón de abajo para aprobar el trabajo y liberar el pago final.' : 'Click the button below to approve the job and release the final payment.'}</li>
      </ol>
      <p style="margin:14px 0 0;font-size:14px;color:#92400e;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;padding:10px 12px;">${isEs
        ? 'Si no respondes, se cobrará tu tarjeta automáticamente 30 minutos después de terminado el trabajo.'
        : "If you don't respond, your card will be charged automatically 30 minutes after the work is finished."}</p>
    </div>
    ${booking.notes ? `<div style="background:#ede9fe;padding:16px 20px;border-radius:8px;margin:20px 0;border:1px solid #c4b5fd;">
      <h3 style="margin-top:0;color:#5b21b6;font-size:14px;">${isEs ? 'Notas del Detallista:' : "Detailer's Notes:"}</h3>
      <p style="margin-bottom:0;color:#4c1d95;font-size:14px;white-space:pre-wrap;">${booking.notes}</p>
    </div>` : ''}
    <div style="text-align:center;">
      <a href="${APP_URL}/${locale}/booking/${booking.id}/approve?code=${booking.confirmationCode}" class="btn" style="background:#8b5cf6;color:white;padding:15px 40px;font-size:16px;font-weight:700;">${isEs ? 'INSPECCIONAR Y APROBAR TRABAJO' : 'INSPECT &amp; APPROVE JOB'}</a>
    </div>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#8b5cf6 0%,#7c3aed 100%)',
    headerText: isEs ? '¡Tu Auto Está Listo! 🚘✨' : 'Your Car is Ready! 🚘✨',
    body,
  });
}

export function approvalReminderTemplate(
  booking: ApprovalReminderData,
  minutesRemaining: number,
): string {
  const isEs = booking.locale === 'es';
  const locale = isEs ? 'es' : 'en';
  const isUrgent = minutesRemaining <= 2;
  const headerGradient = isUrgent
    ? 'linear-gradient(135deg,#ef4444 0%,#dc2626 100%)'
    : 'linear-gradient(135deg,#f59e0b 0%,#d97706 100%)';
  const unit = isEs
    ? (minutesRemaining === 1 ? 'minuto' : 'minutos')
    : (minutesRemaining === 1 ? 'minute' : 'minutes');
  const urgencyLine = isUrgent
    ? `<p style="font-size:15px;font-weight:700;color:#ef4444;">⏰ ${isEs
        ? `Tu tarjeta se cobrará automáticamente en ${minutesRemaining} ${unit}.`
        : `Your card will be charged automatically in ${minutesRemaining} ${unit}.`}</p>`
    : `<p style="font-size:15px;font-weight:600;color:#b45309;">⏳ ${isEs
        ? `En ${minutesRemaining} ${unit} se cobrará tu tarjeta automáticamente si no lo has aprobado.`
        : `In ${minutesRemaining} ${unit} your card will be charged automatically if you haven't approved.`}</p>`;

  const body = `
    <p style="font-size:16px;">${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p style="font-size:16px;">${isEs
      ? `Tu servicio <strong>${booking.service.name}</strong> está completo y esperando tu aprobación.`
      : `Your <strong>${booking.service.name}</strong> is complete and waiting for your approval.`}</p>
    ${urgencyLine}
    <p style="font-size:14px;color:#6b7280;">${isEs
      ? 'Revisa tu vehículo y aprueba el trabajo, o avísanos si algo no está bien.'
      : "Please inspect your vehicle and approve the work, or let us know if something isn't right."}</p>
    <div style="text-align:center;">
      <a href="${APP_URL}/${locale}/booking/${booking.id}/approve?code=${booking.confirmationCode}" class="btn" style="background:#8b5cf6;color:white;padding:15px 40px;font-size:16px;font-weight:700;">${isEs ? 'REVISAR Y APROBAR' : 'REVIEW &amp; APPROVE'}</a>
    </div>`;

  return baseLayout({
    headerGradient,
    headerText: isEs ? 'Recordatorio: ¡Tu auto está listo! 🚘' : 'Reminder: Your Car is Ready! 🚘',
    body,
  });
}

export function chargebackAlertTemplate(data: {
  bookingId: string | number;
  disputeId: string;
  paymentIntentId: string;
  amount: number;
  reason: string;
}): string {
  const amountFormatted = (data.amount / 100).toFixed(2);
  const body = `
    <p><strong>A customer has opened a chargeback dispute. Immediate action required.</strong></p>
    <div style="background:#fef2f2;border:2px solid #dc2626;padding:20px;border-radius:8px;margin:20px 0;">
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Booking ID:</span> ${data.bookingId}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Dispute ID:</span> ${data.disputeId}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Payment Intent:</span> ${data.paymentIntentId}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Disputed Amount:</span> $${amountFormatted}</div>
      <div style="margin:10px 0;"><span style="font-weight:600;color:#4b5563;">Reason:</span> ${data.reason}</div>
    </div>
    <p>Log into the Stripe Dashboard to respond to this dispute. You typically have <strong>7–21 days</strong> to submit evidence.</p>
    <p style="text-align:center;"><a href="${APP_URL}/en/admin/bookings/${data.bookingId}" class="btn" style="background:#dc2626;color:white;">View Booking in Admin</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#dc2626 0%,#991b1b 100%)',
    headerText: '⚠️ Chargeback Alert',
    body,
  });
}

export function jobStartedTemplate(booking: BookingEmailData): string {
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? 'Tu detallador ha llegado a tu ubicación para empezar a trabajar en tu vehículo. Si aún no se ha comunicado contigo, por favor mantente disponible para darle acceso al vehículo. Te avisarán cuando terminen.'
      : "Your detailer has arrived at your location to start working on your vehicle. If they haven't reached you yet, please be available to give them access to the vehicle. They'll update you when they're finished."}</p>
    <div style="background:#fff7ed;border-left:4px solid #f97316;padding:20px;margin:20px 0;border-radius:4px;">
      <h3 style="margin-top:0;color:#ea580c;">${isEs ? 'Tu Detallador Ha Llegado' : 'Your Detailer Has Arrived'}</h3>
      <p><strong>${isEs ? 'Reserva' : 'Booking'}:</strong> ${booking.confirmationCode}</p>
      <p><strong>${isEs ? 'Servicio' : 'Service'}:</strong> ${booking.service.name}</p>
      <p><strong>${isEs ? 'Fecha' : 'Date'}:</strong> ${fmtDate(booking.scheduledDate, isEs ? 'es-US' : 'en-US')}</p>
      <p><strong>${isEs ? 'Hora' : 'Time'}:</strong> ${fmtTime(booking.scheduledTime, isEs)}</p>
    </div>
    <p style="margin-top:30px;"><a href="${APP_URL}/${locale}/booking/${booking.id}/track" class="btn" style="background:#f97316;color:white;">${isEs ? 'Ver Detalles de la Reserva' : 'View Booking Details'}</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#f97316 0%,#ea580c 100%)',
    headerText: isEs ? '¡Tu Detallador Ha Llegado! 🚗' : 'Your Detailer Has Arrived! 🚗',
    body,
    footerLine: isEs ? 'Gracias por elegir Lux' : 'Thank you for choosing Lux',
  });
}

export function enRouteTemplate(booking: BookingEmailData): string {
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? '¡Buenas noticias! Nuestro equipo va en camino y llegará pronto. Por favor asegúrate de que tu vehículo esté accesible.'
      : 'Great news! Our team is heading to you now and should arrive shortly. Please make sure your vehicle is accessible.'}</p>
    <div style="background:#eef2ff;border-left:4px solid #6366f1;padding:20px;margin:20px 0;border-radius:4px;">
      <h3 style="margin-top:0;color:#4f46e5;">${isEs ? 'Detalles de la Cita' : 'Appointment Details'}</h3>
      <p><strong>${isEs ? 'Reserva' : 'Booking'}:</strong> ${booking.confirmationCode}</p>
      <p><strong>${isEs ? 'Servicio' : 'Service'}:</strong> ${booking.service.name}</p>
      <p><strong>${isEs ? 'Fecha' : 'Date'}:</strong> ${fmtDate(booking.scheduledDate, isEs ? 'es-US' : 'en-US')}</p>
      <p><strong>${isEs ? 'Hora' : 'Time'}:</strong> ${fmtTime(booking.scheduledTime, isEs)}</p>
      <p><strong>${isEs ? 'Dirección' : 'Address'}:</strong> ${fmtLocation(booking.location)}</p>
    </div>
    <p>${isEs
      ? `Si tienes alguna pregunta, contáctanos en <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.`
      : `If you have any questions, contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.`}</p>
    <p style="margin-top:30px;"><a href="${APP_URL}/${locale}/booking/${booking.id}/track" class="btn" style="background:#6366f1;color:white;">${isEs ? 'Ver Detalles de la Reserva' : 'View Booking Details'}</a></p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#6366f1 0%,#4f46e5 100%)',
    headerText: isEs ? '¡Tu Detallador Va en Camino! 🚗' : 'Your Detailer Is On The Way! 🚗',
    body,
    footerLine: isEs ? 'Gracias por elegir Lux' : 'Thank you for choosing Lux',
  });
}

export function reviewRequestTemplate(booking: BookingEmailData): string {
  const locale = booking.locale || 'en';
  const isEs = locale === 'es';
  const reviewUrl = `${APP_URL}/${locale}/booking/${booking.id}/review`;
  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${booking.customer.firstName},</p>
    <p>${isEs
      ? `¡Esperamos que te haya encantado tu experiencia de ${booking.service.name}! Tu opinión nos ayuda a mejorar y ayuda a otros clientes a encontrar excelentes detalladores.`
      : `We hope you loved your ${booking.service.name} experience! Your feedback helps us serve you better and helps other customers find great detailers.`}</p>
    <div style="text-align:center;">
      <p style="font-size:18px;font-weight:600;color:#333;margin-bottom:20px;">${isEs ? 'Tómate 30 segundos para dejar una reseña:' : 'Please take 30 seconds to leave a review:'}</p>
      <div style="font-size:24px;color:#fbbf24;margin:20px 0;">☆ ☆ ☆ ☆ ☆</div>
    </div>
    <p style="margin-top:30px;"><a href="${reviewUrl}" class="btn" style="background:#8b5cf6;color:white;">${isEs ? 'Deja Tu Reseña Ahora' : 'Leave Your Review Now'}</a></p>
    <p style="font-size:14px;color:#6b7280;text-align:center;margin-top:20px;">
      ${isEs ? 'O copia y pega' : 'Or copy and paste'}: <a href="${reviewUrl}" style="word-break:break-all;">${reviewUrl}</a>
    </p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#8b5cf6 0%,#7c3aed 100%)',
    headerText: isEs ? '¿Cómo Fue Tu Detallado? ⭐' : 'How Was Your Detail? ⭐',
    body,
    footerLine: isEs ? 'Gracias por elegir Lux' : 'Thank you for choosing Lux',
  });
}

export function contractorApprovedTemplate(contractor: {
  fullName: string;
  locale?: string;
}): string {
  const locale = contractor.locale || 'en';
  const isEs = locale === 'es';
  const loginUrl = `${APP_URL}/${locale}/contractor/login`;

  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${contractor.fullName},</p>
    <p>${isEs
      ? 'Tu solicitud para unirte a la red de contratistas de <strong>Lux</strong> ha sido aprobada.'
      : 'Your application to join the <strong>Lux</strong> contractor network has been approved.'}</p>
    <div style="text-align:center;">
      <a href="${loginUrl}" style="display:inline-block;background:linear-gradient(135deg,#D0B078,#c4a068);color:#131835;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:16px;margin:20px 0;">
        ${isEs ? 'Inicia sesión y comienza a trabajar →' : 'Log in & start accepting jobs →'}
      </a>
    </div>
    <div style="background:#f9fafb;border-left:4px solid #D0B078;padding:20px;margin:20px 0;border-radius:4px;">
      <p style="margin:0;font-weight:600;color:#4b5563;">${isEs ? 'Próximos pasos:' : 'Next steps:'}</p>
      <ul style="margin:10px 0 0 0;padding-left:20px;color:#4b5563;">
        <li>${isEs ? 'Inicia sesión en tu portal de contratista' : 'Log in to your contractor portal'}</li>
        <li>${isEs ? 'Configura tu disponibilidad y zona de servicio' : 'Set up your availability and service area'}</li>
        <li>${isEs ? 'Comienza a recibir y aceptar trabajos' : 'Start receiving and accepting jobs'}</li>
      </ul>
    </div>
    <p>${isEs ? '¡Bienvenido al equipo!' : 'Welcome to the team!'}<br/>${isEs ? 'El equipo de Lux' : 'The Lux Team'}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#131835 0%,#1e2a50 100%)',
    headerText: isEs ? '¡Felicidades, estás aprobado! 🎉' : "Congratulations, You're Approved! 🎉",
    body,
    footerLine: 'Lux — Contractor Network',
  });
}

export function contractorRejectedTemplate(contractor: {
  fullName: string;
  locale?: string;
}): string {
  const locale = contractor.locale || 'en';
  const isEs = locale === 'es';

  const body = `
    <p>${isEs ? 'Hola' : 'Hi'} ${contractor.fullName},</p>
    <p>${isEs
      ? 'Gracias por tu interés en unirte a <strong>Lux</strong>. Después de revisar tu solicitud, lamentamos informarte que no podemos aprobarla en este momento.'
      : "Thank you for your interest in joining <strong>Lux</strong>. After reviewing your application, we're unable to approve it at this time."}</p>
    <p>${isEs
      ? 'Esto puede deberse a información incompleta, área de servicio no cubierta, u otros requisitos.'
      : 'This may be due to incomplete information, uncovered service area, or other requirements.'}</p>
    <p>${isEs
      ? 'Si crees que fue un error o tienes preguntas, no dudes en contactarnos.'
      : "If you believe this was a mistake or have questions, please don't hesitate to reach out."}</p>
    <p>${isEs ? 'Saludos,' : 'Best regards,'}<br/>${isEs ? 'El equipo de Lux' : 'The Lux Team'}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#131835 0%,#1e2a50 100%)',
    headerText: isEs ? 'Actualización de tu solicitud' : 'Application Update',
    body,
  });
}

export function contractorPaidTemplate(booking: BookingEmailData): string {
  const body = `
    <p>Great work!</p>
    <p>The customer has approved booking <strong>${booking.confirmationCode}</strong>. Your payment will be processed per your agreement.</p>
    <p>Keep up the great work!</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)',
    headerText: 'Job Approved! 💰',
    body,
  });
}

export function paymentReminderTemplate(
  booking: BookingEmailData,
  reminderNumber: 1 | 2 | 3,
): string {
  const { customer, service } = booking;
  const payUrl = `${APP_URL}/en/booking/${booking.id}/pay`;
  const cancelUrl = `${APP_URL}/en/customer`;

  const configs = {
    1: {
      headline: 'Your booking is still waiting',
      body: `You started a booking for <strong>${service.name}</strong> a few minutes ago but haven't completed payment yet. Your spot is still reserved — tap below to finish.`,
      urgency: '',
      cta: 'Complete Payment →',
    },
    2: {
      headline: "Don't lose your appointment",
      body: `Your <strong>${service.name}</strong> appointment is still pending payment. We're holding your spot, but it won't last forever.`,
      urgency: 'Your appointment is <strong>not confirmed</strong> until payment is received.',
      cta: 'Pay Now →',
    },
    3: {
      headline: 'Last chance to keep your appointment',
      body: `This is your final reminder for <strong>${service.name}</strong>. If payment is not completed today, your booking will be automatically cancelled and the spot released.`,
      urgency: '⚠️ Your booking will be <strong>cancelled</strong> if not paid within the next few hours.',
      cta: "Complete Payment Before It's Gone →",
    },
  } as const;

  const c = configs[reminderNumber];

  const body = `
    <p>Hi ${customer.firstName},</p>
    <p>${c.body}</p>
    ${c.urgency ? `<div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:12px 16px;margin:16px 0;border-radius:4px;font-size:14px;">${c.urgency}</div>` : ''}
    <div style="background:#f9fafb;border-radius:8px;padding:16px;margin:16px 0;">
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;"><span>Service</span><strong>${service.name}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;"><span>Date</span><strong>${new Date(noonUtc(booking.scheduledDate)).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'America/New_York'})}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;"><span>Amount</span><strong>$${Number(booking.totalAmount).toFixed(2)}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:14px;"><span>Confirmation</span><strong>${booking.confirmationCode}</strong></div>
    </div>
    <div style="text-align:center;margin:24px 0;">
      <a href="${payUrl}" class="btn" style="background:#f59e0b;color:white;padding:14px 28px;font-size:16px;">${c.cta}</a>
    </div>
    <p style="font-size:13px;color:#6b7280;">Don't want this appointment? <a href="${cancelUrl}" style="color:#9ca3af;">Cancel from your dashboard</a></p>
    <p style="font-size:13px;color:#6b7280;">Questions? Contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or ${SUPPORT_PHONE}.</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#f59e0b 0%,#d97706 100%)',
    headerText: c.headline,
    body,
  });
}

const PAYMENT_METHOD_LABELS: Record<string, { en: string; es: string }> = {
  ach:   { en: 'ACH / Direct Deposit', es: 'ACH / Depósito Directo' },
  zelle: { en: 'Zelle',               es: 'Zelle'                  },
  check: { en: 'Check',               es: 'Cheque'                 },
  cash:  { en: 'Cash',                es: 'Efectivo'               },
};

export function payoutConfirmationTemplate(data: PayoutEmailData): string {
  const isEs = data.locale === 'es';
  const fmt = (d: string) =>
    new Date(d + 'T12:00:00Z').toLocaleDateString(isEs ? 'es-US' : 'en-US', {
      month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York',
    });
  const methodLabel =
    PAYMENT_METHOD_LABELS[data.paymentMethod]?.[isEs ? 'es' : 'en'] ?? data.paymentMethod;

  const body = `
    <p>${isEs ? `Hola ${data.contractorName},` : `Hi ${data.contractorName},`}</p>
    <p>${isEs
      ? 'Tu pago semanal ha sido enviado. Aquí están los detalles:'
      : 'Your weekly payout has been sent. Here are the details:'}</p>
    <div style="background:#f9fafb;border-left:4px solid #D0B078;padding:20px;margin:20px 0;border-radius:4px;">
      <div style="display:flex;justify-content:space-between;margin:8px 0;"><span style="font-weight:600;color:#6b7280;">${isEs ? 'Período' : 'Period'}:</span><span>${fmt(data.periodStart)} – ${fmt(data.periodEnd)}</span></div>
      <div style="display:flex;justify-content:space-between;margin:8px 0;"><span style="font-weight:600;color:#6b7280;">${isEs ? 'Trabajos completados' : 'Completed jobs'}:</span><span>${data.totalBookings}</span></div>
      <div style="display:flex;justify-content:space-between;margin:8px 0;border-top:2px solid #D0B078;padding-top:12px;"><span style="font-weight:600;color:#6b7280;">${isEs ? 'Tu pago' : 'Your payout'}:</span><span style="font-size:1.2em;font-weight:bold;color:#16a34a;">$${Number(data.contractorAmount).toFixed(2)}</span></div>
      <div style="display:flex;justify-content:space-between;margin:16px 0 8px;"><span style="font-weight:600;color:#6b7280;">${isEs ? 'Método de pago' : 'Payment method'}:</span><span>${methodLabel}</span></div>
      ${data.notes ? `<div style="display:flex;justify-content:space-between;margin:8px 0;"><span style="font-weight:600;color:#6b7280;">${isEs ? 'Notas' : 'Notes'}:</span><span>${data.notes}</span></div>` : ''}
    </div>
    <p>${isEs
      ? `¿Preguntas? Contáctanos en <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> o llama al ${SUPPORT_PHONE}.`
      : `Questions? Contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or call ${SUPPORT_PHONE}.`}</p>`;

  return baseLayout({
    headerGradient: 'linear-gradient(135deg,#1a2142 0%,#131835 100%)',
    headerText: isEs ? 'Pago Enviado' : 'Payment Sent',
    body,
    footerLine: `Lux · Miami-Dade County · <a href="${APP_URL}">${APP_URL}</a>`,
  });
}
