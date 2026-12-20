package com.edutech.healthcare_appointment_management_system.entity;

import com.fasterxml.jackson.annotation.JsonFormat;

import javax.persistence.Column;
import javax.persistence.Embeddable;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.Arrays;
import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * The days a doctor works and the hours on those days. Kept as data rather than text, so that
 * booking can check it. Stored in three columns of the doctors table.
 */
@Embeddable
public class WorkingHours {

    /** Length of one visit. Visits start on these steps, so two of them can never overlap. */
    public static final int VISIT_MINUTES = 30;

    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("h:mm a", Locale.US);

    // In week order, for example "MONDAY,TUESDAY"
    @Column(name = "work_days", length = 70)
    private String workDays;

    @Column(name = "work_start")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime start;

    @Column(name = "work_end")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime end;

    public List<DayOfWeek> getDays() {
        if (workDays == null || workDays.isEmpty()) return List.of();
        return Arrays.stream(workDays.split(",")).map(DayOfWeek::valueOf).collect(Collectors.toList());
    }

    public void setDays(Collection<DayOfWeek> days) {
        // EnumSet removes repeats and sorts Monday to Sunday
        EnumSet<DayOfWeek> sorted = EnumSet.noneOf(DayOfWeek.class);
        if (days != null) days.stream().filter(java.util.Objects::nonNull).forEach(sorted::add);
        workDays = sorted.stream().map(DayOfWeek::name).collect(Collectors.joining(","));
    }

    public LocalTime getStart() { return start; }
    public void setStart(LocalTime start) { this.start = start; }

    public LocalTime getEnd() { return end; }
    public void setEnd(LocalTime end) { this.end = end; }

    /** Refuses hours nobody could book, such as an end before the start. */
    public static WorkingHours checked(WorkingHours hours) {
        if (hours == null || hours.getDays().isEmpty()) {
            throw new IllegalArgumentException("Choose at least one working day");
        }
        if (hours.start == null || hours.end == null || !hours.start.isBefore(hours.end)) {
            throw new IllegalArgumentException("The working day must end after it starts");
        }
        if (!onStep(hours.start) || !onStep(hours.end)) {
            throw new IllegalArgumentException("Working hours must be on the hour or half past");
        }
        return hours;
    }

    /** True if a whole visit starting at this time fits into the working day. */
    public boolean covers(LocalDateTime time) {
        LocalTime clock = time.toLocalTime();
        return getDays().contains(time.getDayOfWeek())
                && !clock.isBefore(start)
                // Compared in minutes: adding to a late LocalTime would wrap past midnight
                && clock.toSecondOfDay() / 60 + VISIT_MINUTES <= end.toSecondOfDay() / 60;
    }

    public static boolean onStep(LocalTime time) {
        return time.getMinute() % VISIT_MINUTES == 0 && time.getSecond() == 0 && time.getNano() == 0;
    }

    /** For messages: "Mon, Tue, Wed, 9:00 AM to 5:00 PM". */
    public String describe() {
        return getDays().stream().map(d -> d.getDisplayName(TextStyle.SHORT, Locale.US)).collect(Collectors.joining(", "))
                + ", " + start.format(CLOCK) + " to " + end.format(CLOCK);
    }
}
