import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.79.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AppointmentNotificationRequest {
  appointment_id: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { appointment_id }: AppointmentNotificationRequest = await req.json();

    console.log('Processing notification for appointment:', appointment_id);

    // Get full appointment details
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointment')
      .select(`
        *,
        professional:professional_id(name, specialty),
        service:service_id(name, duration_minutes, price),
        business:business_id(name, owner_id)
      `)
      .eq('id', appointment_id)
      .single();

    if (appointmentError || !appointment) {
      console.error('Error fetching appointment:', appointmentError);
      throw new Error('Appointment not found');
    }

    // Get business owner email
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(
      appointment.business.owner_id
    );

    if (userError || !userData.user?.email) {
      console.error('Error fetching user email:', userError);
      throw new Error('Business owner email not found');
    }

    const ownerEmail = userData.user.email;

    // Format appointment date and time
    const appointmentDate = new Date(appointment.appointment_date);
    const formattedDate = appointmentDate.toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    const formattedTime = appointment.appointment_time.substring(0, 5);

    // Prepare email content
    const emailSubject = '🔔 Novo agendamento recebido - Flinx';
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .info-box { background: white; padding: 20px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #667eea; }
            .info-row { margin: 10px 0; }
            .label { font-weight: 600; color: #667eea; }
            .value { color: #333; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
            .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Novo Agendamento!</h1>
            </div>
            <div class="content">
              <p>Olá! Um novo agendamento foi realizado no <strong>${appointment.business.name}</strong>.</p>
              
              <div class="info-box">
                <div class="info-row">
                  <span class="label">👤 Cliente:</span>
                  <span class="value">${appointment.client_name}</span>
                </div>
                <div class="info-row">
                  <span class="label">📞 Telefone:</span>
                  <span class="value">${appointment.client_phone}</span>
                </div>
                ${appointment.client_email ? `
                <div class="info-row">
                  <span class="label">📧 Email:</span>
                  <span class="value">${appointment.client_email}</span>
                </div>
                ` : ''}
              </div>

              <div class="info-box">
                <div class="info-row">
                  <span class="label">💇 Profissional:</span>
                  <span class="value">${appointment.professional.name}</span>
                </div>
                <div class="info-row">
                  <span class="label">✂️ Serviço:</span>
                  <span class="value">${appointment.service.name}</span>
                </div>
                <div class="info-row">
                  <span class="label">⏱️ Duração:</span>
                  <span class="value">${appointment.service.duration_minutes} minutos</span>
                </div>
                <div class="info-row">
                  <span class="label">💰 Preço:</span>
                  <span class="value">€${appointment.service.price}</span>
                </div>
              </div>

              <div class="info-box">
                <div class="info-row">
                  <span class="label">📅 Data:</span>
                  <span class="value">${formattedDate}</span>
                </div>
                <div class="info-row">
                  <span class="label">🕐 Hora:</span>
                  <span class="value">${formattedTime}</span>
                </div>
              </div>

              ${appointment.notes ? `
              <div class="info-box">
                <div class="info-row">
                  <span class="label">📝 Observações:</span>
                  <p class="value">${appointment.notes}</p>
                </div>
              </div>
              ` : ''}

              <p style="text-align: center;">
                <a href="https://${req.headers.get('host')}" class="button">
                  Aceder ao Flinx
                </a>
              </p>
            </div>
            <div class="footer">
              <p>Este é um email automático do Flinx - Sistema de Gestão de Agendamentos</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // TODO: Send email notification
    // Email functionality will be added after proper Resend configuration
    console.log('Email notification prepared for:', ownerEmail);
    console.log('Subject:', emailSubject);
    console.log('Appointment details:', {
      client: appointment.client_name,
      professional: appointment.professional.name,
      service: appointment.service.name,
      date: formattedDate,
      time: formattedTime
    });

    return new Response(
      JSON.stringify({ success: true, message: 'Notification processed' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Error in send-appointment-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});