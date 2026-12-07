package tn.medical.doctor;

import org.springframework.boot.CommandLineRunner;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.stereotype.Component;
import tn.medical.doctor.Repositories.*;

import java.time.*;
import java.util.ArrayList;
import java.util.List;

/** Demo data: 3 doctors linked to auth-service users 3, 4, 5 + 7 days of 30-minute slots. */
@Component
@EnableScheduling
public class DataSeeder implements CommandLineRunner {

    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");
    private final SpecialtyRepository specialties;
    private final DoctorRepository doctors;
    private final SlotRepository slots;

    public DataSeeder(SpecialtyRepository s, DoctorRepository d, SlotRepository sl) {
        this.specialties = s; this.doctors = d; this.slots = sl;
    }

    @Override
    public void run(String... args) {
        if (specialties.count() == 0) {
            for (String n : List.of("Médecine générale", "Cardiologie", "Dermatologie", "Pédiatrie", "Ophtalmologie"))
                specialties.save(new Specialty(null, n));
        }
        if (doctors.count() > 0) return;
        var sp = specialties.findAll();
        Specialty cardio = pick(sp, "Cardiologie"), derm = pick(sp, "Dermatologie"), gen = pick(sp, "Médecine générale");
        List<Doctor> ds = List.of(
                doctors.save(Doctor.builder().userId(3L).name("Dr Sami Ben Salah").specialty(cardio)
                        .address("12 Avenue Habib Bourguiba").city("Tunis").phone("71000001").feeTnd(80)
                        .bio("Cardiologue, 15 ans d'expérience en cardiologie préventive.").build()),
                doctors.save(Doctor.builder().userId(4L).name("Dr Leila Trabelsi").specialty(derm)
                        .address("5 Rue de Marseille").city("Sousse").phone("71000002").feeTnd(60)
                        .bio("Dermatologue, spécialiste des maladies de la peau et de l'allergologie.").build()),
                doctors.save(Doctor.builder().userId(5L).name("Dr Karim Gharbi").specialty(gen)
                        .address("30 Route de Tunis").city("Sfax").phone("71000003").feeTnd(40)
                        .bio("Médecin généraliste, consultations adultes et enfants.").build()));

        LocalDate today = LocalDate.now(TUNIS);
        List<Slot> all = new ArrayList<>();
        for (Doctor d : ds) {
            for (int day = 1; day <= 7; day++) {
                LocalDate date = today.plusDays(day);
                if (date.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
                addRange(all, d, date, LocalTime.of(9, 0), LocalTime.of(12, 0));
                addRange(all, d, date, LocalTime.of(14, 0), LocalTime.of(16, 0));
            }
        }
        slots.saveAll(all);
    }

    private void addRange(List<Slot> out, Doctor d, LocalDate date, LocalTime from, LocalTime to) {
        for (LocalTime t = from; t.isBefore(to); t = t.plusMinutes(30)) {
            Instant s = date.atTime(t).atZone(TUNIS).toInstant();
            out.add(Slot.builder().doctorId(d.getId()).startTime(s).endTime(s.plusSeconds(1800)).build());
        }
    }

    private Specialty pick(List<Specialty> l, String n) {
        return l.stream().filter(s -> s.getName().equals(n)).findFirst().orElseThrow();
    }
}
