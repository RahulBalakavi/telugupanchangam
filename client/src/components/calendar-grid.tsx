import { ChevronLeft, ChevronRight, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CalendarDay } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { festivalContent } from "@/lib/festival-content";
import { Input } from "@/components/ui/input";
import { parseTypedDate } from "@/lib/parse-date";
import { useLanguage } from "@/hooks/use-language";
import { useState, type FormEvent } from "react";

interface CalendarGridProps {
  days: CalendarDay[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  onDayClick: (day: CalendarDay) => void;
  selectedDate?: Date;
  highlightedDate?: string | null;
  isLoading?: boolean;
  /** Called with "YYYY-MM-DD" when someone types a valid date and presses Go. */
  onDateJump?: (isoDate: string) => void;
}

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekDaysTelugu = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];

export function CalendarGrid({
  days,
  currentMonth,
  onMonthChange,
  onDayClick,
  selectedDate,
  highlightedDate,
  isLoading,
  onDateJump,
}: CalendarGridProps) {
  const { t } = useLanguage();
  const [typedDate, setTypedDate] = useState("");
  const [dateError, setDateError] = useState(false);

  const submitTypedDate = (e: FormEvent) => {
    e.preventDefault();
    const iso = parseTypedDate(typedDate);
    if (!iso) {
      setDateError(true);
      return;
    }
    setDateError(false);
    setTypedDate("");
    onDateJump?.(iso);
  };

  const goToPreviousMonth = () => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() - 1);
    onMonthChange(newDate);
  };

  const goToNextMonth = () => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() + 1);
    onMonthChange(newDate);
  };

  const goToToday = () => {
    onMonthChange(new Date());
  };

  const monthYear = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  if (isLoading) {
    return (
      <Card data-testid="card-calendar-loading">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4 flex-wrap">
          <Skeleton className="h-8 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-9" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-calendar">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4 flex-wrap">
        <CardTitle className="font-display text-lg tracking-[0.12em] uppercase" data-testid="text-month-year">
          {monthYear}
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPreviousMonth}
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={goToToday}
            data-testid="button-today"
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextMonth}
            data-testid="button-next-month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {onDateJump && (
          <form
            onSubmit={submitTypedDate}
            className="w-full flex flex-wrap items-center gap-2"
            data-testid="form-date-jump"
          >
            <Input
              value={typedDate}
              onChange={(e) => {
                setTypedDate(e.target.value);
                if (dateError) setDateError(false);
              }}
              placeholder={t("తేదీ: DD/MM/YYYY", "Go to date: DD/MM/YYYY")}
              aria-label={t("తేదీ టైప్ చేయండి", "Type a date")}
              aria-invalid={dateError}
              inputMode="numeric"
              className={cn("h-9 max-w-[220px]", dateError && "border-destructive")}
              data-testid="input-date-jump"
            />
            <Button type="submit" variant="outline" size="sm" data-testid="button-date-jump">
              {t("వెళ్ళు", "Go")}
            </Button>
            {dateError && (
              <span className="text-xs text-destructive" role="alert" data-testid="text-date-jump-error">
                {t("సరైన తేదీ ఇవ్వండి (ఉదా. 25/12/2026)", "Enter a valid date, e.g. 25/12/2026")}
              </span>
            )}
          </form>
        )}
      </CardHeader>
      
      <CardContent className="p-2 md:p-4">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day, i) => (
            <div
              key={day}
              className={cn(
                "text-center py-2 text-sm font-medium",
                i === 0 && "text-destructive"
              )}
            >
              <span className="hidden sm:inline">{day}</span>
              <span className="sm:hidden">{weekDaysTelugu[i]}</span>
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            const isSelected = selectedDate && 
              day.date.toDateString() === selectedDate.toDateString();
            const dayDateStr = day.date instanceof Date && !isNaN(day.date.getTime()) 
              ? day.date.toISOString().split('T')[0] 
              : '';
            const isHighlighted = highlightedDate && dayDateStr === highlightedDate;
            const dayOfWeek = day.date.getDay();
            const isSunday = dayOfWeek === 0;
            
            return (
              <button
                key={index}
                onClick={() => onDayClick(day)}
                className={cn(
                  "relative p-1.5 md:p-2 min-h-[60px] md:min-h-[80px] rounded-lg transition-all border border-transparent text-left",
                  day.isToday
                    ? "bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-md"
                    : "hover-elevate active-elevate-2 hover:border-primary/40",
                  !day.isCurrentMonth && "opacity-40",
                  isSelected && !isHighlighted && !day.isToday && "bg-primary/10 border-primary/30",
                  isHighlighted && "ring-2 ring-accent ring-offset-2 bg-accent/15 animate-pulse",
                  isSunday && !day.isToday && "text-destructive",
                  !day.isToday && day.festivals.some((f) => festivalContent(f.id)?.gallery?.length) &&
                    "border-[hsl(var(--gold)/0.7)] bg-gradient-to-br from-[hsl(var(--saffron)/0.12)] to-[hsl(var(--gold)/0.10)] shadow-[0_0_12px_-4px_hsl(var(--saffron)/0.6)]"
                )}
                data-testid={`button-day-${dayDateStr || index}`}
              >
                <div className="flex flex-col h-full">
                  <div className="flex items-start justify-between gap-1">
                    <span className={cn("text-sm md:text-base font-semibold")}>
                      {day.date.getDate()}
                    </span>
                    {day.panchang && (
                      <span className={cn(
                        "text-[10px] md:text-xs font-telugu",
                        day.isToday ? "text-primary-foreground/90" : "text-muted-foreground"
                      )}>
                        {day.panchang.teluguDate}
                      </span>
                    )}
                  </div>

                  {day.panchang && (
                    <div className="mt-auto pt-1 space-y-0.5">
                      <p className={cn(
                        "text-[9px] md:text-[10px] font-telugu truncate",
                        day.isToday ? "text-primary-foreground/90" : "text-muted-foreground"
                      )}>
                        {day.panchang.tithiTelugu}
                      </p>
                      {day.panchang.isSpecialDay && !day.isToday && (
                        <Badge
                          variant="secondary"
                          className="text-[8px] md:text-[9px] px-1 py-0 h-auto"
                        >
                          {day.panchang.specialDayInfo?.split(' ')[0]}
                        </Badge>
                      )}
                    </div>
                  )}

                  {day.festivals.length > 0 && (
                    <div className="absolute bottom-1.5 right-1.5">
                      <div className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        day.isToday ? "bg-primary-foreground" : "bg-primary shadow-[0_0_6px_hsl(var(--saffron))]"
                      )} />
                    </div>
                  )}

                  {day.eclipses && day.eclipses.length > 0 && (
                    <div
                      className="absolute top-1 right-1"
                      data-testid={`eclipse-marker-${day.date.toISOString().split("T")[0]}`}
                      title={day.eclipses[0].type === "solar" ? "Solar Eclipse" : "Lunar Eclipse"}
                    >
                      {day.eclipses[0].type === "solar" ? (
                        <Sun className={cn(
                          "h-3 w-3 md:h-3.5 md:w-3.5",
                          day.isToday ? "text-primary-foreground" : "text-orange-500"
                        )} />
                      ) : (
                        <Moon className={cn(
                          "h-3 w-3 md:h-3.5 md:w-3.5",
                          day.isToday ? "text-primary-foreground" : "text-indigo-500 dark:text-indigo-400"
                        )} />
                      )}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
