package tn.medical.auth;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Demo accounts. IDs are assigned in this order on an empty database:
 * 1 admin, 2 patient, 3-5 doctors. doctor-service seeds doctor profiles for user ids 3, 4 and 5.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder enc;

    public DataSeeder(UserRepository users, PasswordEncoder enc) { this.users = users; this.enc = enc; }

    @Override
    public void run(String... args) {
        if (users.count() > 0) return;
        add("admin@medical.tn", "Admin123!", Role.ADMIN, "Admin", "Plateforme", "70000000");
        add("khouloud@medical.tn", "Patient123!", Role.PATIENT, "Khouloud", "Ben Ali", "22111222");
        add("dr.bensalah@medical.tn", "Doctor123!", Role.DOCTOR, "Sami", "Ben Salah", "71000001");
        add("dr.trabelsi@medical.tn", "Doctor123!", Role.DOCTOR, "Leila", "Trabelsi", "71000002");
        add("dr.gharbi@medical.tn", "Doctor123!", Role.DOCTOR, "Karim", "Gharbi", "71000003");
    }

    private void add(String email, String pwd, Role role, String fn, String ln, String phone) {
        users.save(User.builder().email(email).passwordHash(enc.encode(pwd)).role(role)
                .firstName(fn).lastName(ln).phone(phone).birthDate(LocalDate.of(1990, 5, 17)).build());
    }
}
