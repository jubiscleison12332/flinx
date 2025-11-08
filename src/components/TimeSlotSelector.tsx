import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface TimeSlotSelectorProps {
  businessId: string;
  professionalId: string;
  serviceId: string;
  selectedDate: string;
  onTimeSelect: (time: string) => void;
  selectedTime?: string;
}

interface TimeSlot {
  time: string;
  available: boolean;
}

export const TimeSlotSelector = ({
  businessId,
  professionalId,
  serviceId,
  selectedDate,
  onTimeSelect,
  selectedTime,
}: TimeSlotSelectorProps) => {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [serviceDuration, setServiceDuration] = useState(30);

  useEffect(() => {
    if (businessId && professionalId && serviceId && selectedDate) {
      fetchAvailableSlots();
    }
  }, [businessId, professionalId, serviceId, selectedDate]);

  const fetchAvailableSlots = async () => {
    setLoading(true);
    try {
      // Fetch service duration
      const { data: service } = await supabase
        .from("service")
        .select("duration_minutes")
        .eq("id", serviceId)
        .single();

      if (service) {
        setServiceDuration(service.duration_minutes);
      }

      // Fetch business schedule
      const { data: business } = await supabase
        .from("business")
        .select("schedule")
        .eq("id", businessId)
        .single();

      // Fetch professional availability
      const { data: professional } = await supabase
        .from("professional")
        .select("available_start, available_end, breaks")
        .eq("id", professionalId)
        .single();

      // Fetch existing appointments for the date and professional
      const { data: appointments } = await supabase
        .from("appointment")
        .select("appointment_time, service:service_id(duration_minutes)")
        .eq("business_id", businessId)
        .eq("professional_id", professionalId)
        .eq("appointment_date", selectedDate)
        .neq("status", "cancelado");

      // Get day of week from date
      const date = new Date(selectedDate + "T00:00:00");
      const dayOfWeek = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][date.getDay()];

      // Get working hours
      let startTime = "09:00";
      let endTime = "19:00";

      if (business?.schedule && business.schedule[dayOfWeek]) {
        const daySchedule = business.schedule[dayOfWeek];
        if (daySchedule.closed) {
          setTimeSlots([]);
          setLoading(false);
          return;
        }
        startTime = daySchedule.open || startTime;
        endTime = daySchedule.close || endTime;
      }

      if (professional) {
        startTime = professional.available_start || startTime;
        endTime = professional.available_end || endTime;
      }

      // Generate time slots
      const slots: TimeSlot[] = [];
      const [startHour, startMinute] = startTime.split(":").map(Number);
      const [endHour, endMinute] = endTime.split(":").map(Number);

      const startMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;

      for (let minutes = startMinutes; minutes < endMinutes; minutes += 30) {
        const hour = Math.floor(minutes / 60);
        const minute = minutes % 60;
        const timeStr = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;

        // Check if time slot conflicts with existing appointments
        const hasConflict = appointments?.some((apt) => {
          const aptTime = apt.appointment_time;
          const aptDuration = apt.service?.duration_minutes || 30;
          
          const [aptHour, aptMinute] = aptTime.split(":").map(Number);
          const aptStartMinutes = aptHour * 60 + aptMinute;
          const aptEndMinutes = aptStartMinutes + aptDuration;

          // Check if the new slot would overlap with this appointment
          const slotEndMinutes = minutes + (service?.duration_minutes || 30);
          
          return (
            (minutes >= aptStartMinutes && minutes < aptEndMinutes) ||
            (slotEndMinutes > aptStartMinutes && slotEndMinutes <= aptEndMinutes) ||
            (minutes <= aptStartMinutes && slotEndMinutes >= aptEndMinutes)
          );
        });

        // Check if in break time
        let isBreak = false;
        if (professional?.breaks && Array.isArray(professional.breaks)) {
          isBreak = professional.breaks.some((breakTime: any) => {
            if (breakTime && typeof breakTime === 'object' && breakTime.start && breakTime.end) {
              const [breakStart] = breakTime.start.split(":");
              const [breakEnd] = breakTime.end.split(":");
              return timeStr >= breakStart && timeStr < breakEnd;
            }
            return false;
          });
        }

        slots.push({
          time: timeStr,
          available: !hasConflict && !isBreak,
        });
      }

      setTimeSlots(slots);
    } catch (error) {
      console.error("Error fetching time slots:", error);
      toast.error("Erro ao carregar horários disponíveis");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (timeSlots.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhum horário disponível para esta data
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {timeSlots.map((slot) => (
          <Button
            key={slot.time}
            variant={selectedTime === slot.time ? "default" : slot.available ? "outline" : "secondary"}
            size="sm"
            disabled={!slot.available}
            onClick={() => slot.available && onTimeSelect(slot.time)}
            className={
              !slot.available
                ? "opacity-50 cursor-not-allowed"
                : selectedTime === slot.time
                ? "ring-2 ring-primary"
                : ""
            }
          >
            {slot.time}
          </Button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 border border-border rounded"></div>
          <span>Disponível</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-secondary rounded"></div>
          <span>Ocupado</span>
        </div>
      </div>
    </div>
  );
};
