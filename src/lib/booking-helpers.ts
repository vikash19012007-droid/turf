import { prisma } from "./prisma";
import { getDayOfWeekFromDateStr, isPeakHour } from "./utils";

export interface SlotAvailabilityItem {
  hour: number;
  label: string;
  status: "AVAILABLE" | "BOOKED" | "BLOCKED" | "PAST" | "UNAVAILABLE_2HR";
  price: number;
  isPeak: boolean;
  reason?: string;
}

export async function getTurfDayAvailability(
  turfId: string,
  dateStr: string,
  durationHours: 1 | 2 = 1
) {
  const [turf, setting, bookedSlots, blockedSlots] = await Promise.all([
    prisma.turf.findUnique({
      where: { id: turfId },
      include: { schedules: true },
    }),
    prisma.setting.findUnique({ where: { id: "default" } }),
    prisma.bookedSlot.findMany({
      where: { turfId, date: dateStr },
      select: { hour: true },
    }),
    prisma.blockedSlot.findMany({
      where: {
        date: dateStr,
        OR: [{ turfId }, { turfId: null }],
      },
    }),
  ]);

  if (!turf) {
    throw new Error("Turf not found");
  }

  const cfg = setting ?? {
    peakStartHour: 17,
    peakEndHour: 22,
    weekendPeakEnabled: true,
    taxPercent: 18,
  };

  const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
  const schedule = turf.schedules.find((s) => s.dayOfWeek === dayOfWeek) ?? {
    openHour: 6,
    closeHour: 23,
    allow1Hr: true,
    allow2Hr: true,
  };

  const holidayBlock = blockedSlots.find((b) => b.isHoliday || b.startHour === null);
  const bookedHourSet = new Set(bookedSlots.map((b) => b.hour));
  const blockedHourMap = new Map<number, string>();
  for (const b of blockedSlots) {
    if (b.startHour !== null) {
      blockedHourMap.set(b.startHour, b.reason);
    }
  }

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const currentHour = now.getHours();

  const hourlyBase: {
    hour: number;
    rawFree: boolean;
    rawStatus: "AVAILABLE" | "BOOKED" | "BLOCKED" | "PAST";
    price: number;
    isPeak: boolean;
    reason?: string;
  }[] = [];

  for (let h = schedule.openHour; h < schedule.closeHour; h++) {
    const peak = isPeakHour(
      dateStr,
      h,
      cfg.peakStartHour,
      cfg.peakEndHour,
      cfg.weekendPeakEnabled
    );
    const price = peak ? turf.peakPricePerHour : turf.pricePerHour;

    if (holidayBlock) {
      hourlyBase.push({
        hour: h,
        rawFree: false,
        rawStatus: "BLOCKED",
        price,
        isPeak: peak,
        reason: holidayBlock.reason || "Holiday / Facility Closed",
      });
      continue;
    }

    if (dateStr < todayStr || (dateStr === todayStr && h <= currentHour)) {
      hourlyBase.push({
        hour: h,
        rawFree: false,
        rawStatus: "PAST",
        price,
        isPeak: peak,
        reason: "Time passed",
      });
      continue;
    }

    if (blockedHourMap.has(h)) {
      hourlyBase.push({
        hour: h,
        rawFree: false,
        rawStatus: "BLOCKED",
        price,
        isPeak: peak,
        reason: blockedHourMap.get(h),
      });
      continue;
    }

    if (bookedHourSet.has(h)) {
      hourlyBase.push({
        hour: h,
        rawFree: false,
        rawStatus: "BOOKED",
        price,
        isPeak: peak,
        reason: "Already booked",
      });
      continue;
    }

    hourlyBase.push({
      hour: h,
      rawFree: true,
      rawStatus: "AVAILABLE",
      price,
      isPeak: peak,
    });
  }

  const slots: SlotAvailabilityItem[] = hourlyBase.map((slot, idx) => {
    if (!slot.rawFree) {
      return {
        hour: slot.hour,
        label: `${String(slot.hour).padStart(2, "0")}:00`,
        status: slot.rawStatus,
        price: slot.price,
        isPeak: slot.isPeak,
        reason: slot.reason,
      };
    }

    if (durationHours === 2) {
      const next = hourlyBase[idx + 1];
      if (!next || !next.rawFree) {
        return {
          hour: slot.hour,
          label: `${String(slot.hour).padStart(2, "0")}:00`,
          status: "UNAVAILABLE_2HR",
          price: slot.price + (next?.price ?? slot.price),
          isPeak: slot.isPeak || Boolean(next?.isPeak),
          reason: "Next consecutive hour is unavailable",
        };
      }
      return {
        hour: slot.hour,
        label: `${String(slot.hour).padStart(2, "0")}:00`,
        status: "AVAILABLE",
        price: slot.price + next.price,
        isPeak: slot.isPeak || next.isPeak,
      };
    }

    return {
      hour: slot.hour,
      label: `${String(slot.hour).padStart(2, "0")}:00`,
      status: "AVAILABLE",
      price: slot.price,
      isPeak: slot.isPeak,
    };
  });

  return {
    turf,
    schedule,
    holidayReason: holidayBlock?.reason ?? null,
    taxPercent: cfg.taxPercent,
    slots,
  };
}
