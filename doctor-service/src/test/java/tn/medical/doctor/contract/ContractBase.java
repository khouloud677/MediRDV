package tn.medical.doctor.contract;

import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import io.restassured.module.mockmvc.RestAssuredMockMvc;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tn.medical.doctor.*;
import tn.medical.doctor.Dtos.*;
import tn.medical.doctor.Repositories.DoctorRepository;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

/**
 * Provider-side base class: the generated contract tests extend it. The service layer is mocked and
 * driven by the IDs used in the contracts (slot 1 = free, slot 2 = taken, slot 3 = hold expired).
 */
public abstract class ContractBase {

    static final String RID = "11111111-1111-1111-1111-111111111111";
    static final String RID_EXPIRED = "22222222-2222-2222-2222-222222222222";

    @BeforeEach
    public void setup() {
        SlotService service = mock(SlotService.class);

        SlotDto slot = new SlotDto(1L, 10L, Instant.parse("2030-01-02T09:00:00Z"),
                Instant.parse("2030-01-02T09:30:00Z"), SlotStatus.RESERVED);
        DoctorDto doctor = new DoctorDto(10L, 3L, "Dr Sami Ben Salah", 2L, "Cardiologie",
                "12 Avenue Habib Bourguiba", "Tunis", "71000001", null, 80);

        when(service.reserve(1L, 7L)).thenReturn(new ReservationResponse(RID, Instant.parse("2030-01-01T00:00:00Z"), slot, doctor));
        when(service.reserve(2L, 7L)).thenThrow(new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible"));
        doThrow(new ApiException(HttpStatus.GONE, "La réservation a expiré")).when(service).confirm(3L, RID_EXPIRED, 100L);

        var mapper = JsonMapper.builder().addModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS).build();
        RestAssuredMockMvc.standaloneSetup(
                MockMvcBuilders.standaloneSetup(new SlotController(service, mock(DoctorRepository.class)))
                        .setControllerAdvice(new GlobalExceptionHandler())
                        .setMessageConverters(new MappingJackson2HttpMessageConverter(mapper)));
    }
}
