package tn.medical.doctor;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "doctors")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Doctor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private Long userId;
    @Column(nullable = false)
    private String name;
    @ManyToOne(fetch = FetchType.EAGER)
    private Specialty specialty;
    private String address;
    private String city;
    private String phone;
    @Column(length = 1000)
    private String bio;
    private Integer feeTnd;
}
