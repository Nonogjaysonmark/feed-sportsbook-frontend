/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useState, useMemo } from "preact/hooks";
import { isMobile } from "@/state/isMobile";

interface DateSelectorProps {
  selectDate: (timeStamp: number) => void;
}

export const DateSelector: FunctionComponent<DateSelectorProps> = ({ selectDate }) => {
  // Generate dates for one week starting from today
  const weekDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      // Get start of day timestamp (00:00:00)
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const timestamp = startOfDay.getTime();
      
      // Format date as "DD.MM DAY"
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
      const dayName = dayNames[date.getDay()];
      
      dates.push({
        label: `${day}.${month} ${dayName}`,
        timestamp,
        dateKey: `${day}.${month} ${dayName}`
      });
    }
    
    return dates;
  }, []);

  // Track selected date (default to today)
  const [selectedDate, setSelectedDate] = useState<string>(weekDates[0]?.dateKey || '');

  const handleDateClick = (dateKey: string, timestamp: number) => {
    setSelectedDate(dateKey);
    selectDate(timestamp);
  };

  return (
    <div className="flex w-full overflow-x-auto bg-white/5 items-center gap-2 p-3 rounded-[4px]">
      {weekDates.map((date) => (
        <button
          key={date.dateKey}
          onClick={() => handleDateClick(date.dateKey, date.timestamp)}
          className={`h-[28px] px-2 min-w-fit text-[13px] rounded-[4px] border border-white/60 focus:outline-none ${selectedDate === date.dateKey ? 'bg-white text-black' : ''} ${!isMobile.value ? 'hover:bg-white/20' : ''}`}
        >
          {date.label}
        </button>
      ))}
    </div>
  );
};