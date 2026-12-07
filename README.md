# MediRDV – Plateforme de gestion de rendez-vous médicaux

Application microservices : **Spring Boot 3.3 · Java 21 · Spring Cloud (Gateway, Eureka) · JWT · RabbitMQ · Kafka · WebFlux · Spring Cloud Contract** + frontend **React / Vite / TypeScript / Tailwind / FullCalendar**.

## Architecture

```
React (5173) ──► api-gateway (8080) ──► auth-service         (8081)  PostgreSQL auth_db
                  JWT validation   ├──► doctor-service       (8082)  PostgreSQL doctor_db   (slots, specialties)
                  CORS, routing    ├──► appointment-service  (8083)  PostgreSQL appointment_db
                  lb:// via Eureka ├──► notification-service (8084)  WebFlux + R2DBC + SSE
                                   └──► analytics-service    (8085)  Kafka consumer
 discovery-server / Eureka (8761)
 appointment-service ──REST (Eureka)──► doctor-service       reservation protocol
 appointment-service ──outbox──► RabbitMQ ──► notification-service ──SSE──► browser
                              └► Kafka (appointments.events) ──► analytics-service ──► admin dashboard
```

| Course topic | Where |
|---|---|
| Microservices, REST, DB per service | 7 modules, DTO + validation + global exception handlers |
| Eureka | every service registers; gateway routes with `lb://` |
| Spring Cloud Gateway | `api-gateway`: routes, CORS, global JWT filter, blocks internal endpoints |
| Spring Security + JWT | `auth-service` (BCrypt, HS256 JWT, `@PreAuthorize`); gateway validates the token and injects trusted `X-User-*` headers; roles PATIENT / DOCTOR / ADMIN |
| RabbitMQ | topic exchange `appointments.exchange` → queue `notification.queue` |
| Kafka | topic `appointments.events` → `analytics-service` (admin statistics) |
| WebFlux | `notification-service`: reactive controller, R2DBC, **SSE** `/notifications/stream` |
| Contract tests | REST: `doctor-service` (provider) ↔ `appointment-service` (consumer) · Messaging: `appointment-service` ↔ `notification-service` |

### Double-booking protection (key design point)
`doctor-service` is the only authority on slot state: `AVAILABLE → RESERVED (60 s hold) → BOOKED`.
Every transition is a **single conditional SQL UPDATE** using the database clock; an expired hold is treated as free lazily (no scheduler needed for correctness).
`appointment-service` runs a saga: reserve → save `PENDING` → confirm → `CONFIRMED` + **transactional outbox** row → relay publishes to RabbitMQ and Kafka.
Failures release the hold; a crash is covered by the TTL and a sweeper. `Idempotency-Key` makes retries safe, and a partial unique index on `appointments(slot_id)` is the last line of defence.
Reschedule secures the new slot first and frees the old one only afterwards.
The frontend only *displays* availability; on conflict the server answers `409` and the UI refreshes the slots.

Dates: the API uses UTC instants (`Instant`, ISO-8601). Display is converted to `Africa/Tunis`.

## Run it

Prerequisites: JDK 21, Maven 3.9+, Docker, Node 20+.

```bash
# 1. infrastructure (PostgreSQL, RabbitMQ, Kafka)
docker compose up -d

# 2. build everything (also runs the contract tests; doctor-service builds first and publishes the stubs)
mvn clean install

# 3. start the services, in this order (one terminal each, or .\start-all.ps1 on Windows)
mvn -pl discovery-server spring-boot:run
mvn -pl api-gateway spring-boot:run
mvn -pl auth-service spring-boot:run
mvn -pl doctor-service spring-boot:run
mvn -pl appointment-service spring-boot:run
mvn -pl notification-service spring-boot:run
mvn -pl analytics-service spring-boot:run

# 4. frontend
cd frontend && npm install && npm run dev        # http://localhost:5173
```

Fully containerised alternative: `docker compose --profile full up --build`.

Start with an **empty database**: `auth-service` and `doctor-service` seed demo data and rely on user ids 1–5.

| Role | E-mail | Password |
|---|---|---|
| Patient (Khouloud) | khouloud@medical.tn | Patient123! |
| Doctor | dr.bensalah@medical.tn (also dr.trabelsi@…, dr.gharbi@…) | Doctor123! |
| Admin | admin@medical.tn | Admin123! |

Checks: Eureka http://localhost:8761 (all 6 services + gateway) · RabbitMQ http://localhost:15672 (guest/guest) · Gateway routes http://localhost:8080/actuator/gateway/routes

## Demo script for the presentation
1. Log in as **Khouloud** → dashboard → *Prendre un rendez-vous* → pick Dr Ben Salah → slot → confirm.
2. In a second browser window log in as **Dr Ben Salah**: the calendar shows the appointment and a notification pops up live (SSE).
3. Try to book the same slot from a second patient account (register one): the server answers `409`, the UI refreshes.
4. Patient: reschedule, then cancel (24 h rule). Doctor: add availability by dragging on the calendar.
5. **Admin**: statistics (fed by Kafka), manage specialties, doctors, patients, monitor appointments.
6. Show RabbitMQ management (exchange/queue) and Eureka.

### Show the service flow in terminals and Postman
Start each Spring service in its own terminal using the commands above. When a request is made through port `8080`, the gateway prints `[FLOW][GATEWAY] IN/OUT`; the participating services print matching `[FLOW]` stages. For a booking, point out these messages in order:

1. Gateway routes `POST /api/appointments` to `appointment-service`.
2. `appointment-service` logs `BOOKING START`, then `REQUEST doctor-service action=reserve`.
3. `doctor-service` logs `SLOT_RESERVED`; appointment-service logs the reserve response, saves `PENDING`, then requests confirmation.
4. Doctor-service logs `SLOT_BOOKED`; appointment-service logs `CONFIRMED` and `OUTBOX QUEUED`.
5. The outbox relay logs `RABBIT_SENT` and `KAFKA_ACKNOWLEDGED`.
6. `notification-service` logs `RABBIT_RECEIVED`, `SAVED`, and an `SSE_BROADCAST` attempt; `analytics-service` logs `KAFKA_RECEIVED` and `RECORDED`.

The logs show event type and IDs, not credentials or message contents. `SSE_BROADCAST result=OK` means a connected stream received the event; `FAIL_ZERO_SUBSCRIBER` means no browser/client was listening at that moment. RabbitMQ and Kafka are asynchronous, so those last service logs may appear shortly after the HTTP response.

For a Postman demonstration, set `baseUrl` to `http://localhost:8080`:

1. `POST {{baseUrl}}/api/auth/login`, JSON body `{"email":"khouloud@medical.tn","password":"Patient123!"}`. Copy `token` from the response into a `patientToken` environment variable.
2. With Bearer token `{{patientToken}}`, call `GET {{baseUrl}}/api/doctors?size=20`; choose a doctor ID.
3. Call `GET {{baseUrl}}/api/doctors/{{doctorId}}/slots?from={{fromUtc}}&to={{toUtc}}`, using future ISO-8601 UTC timestamps. Choose a slot whose status is `AVAILABLE`.
4. Call `POST {{baseUrl}}/api/appointments` with Bearer token `{{patientToken}}`, header `Idempotency-Key: demo-booking-001`, and JSON body `{"slotId":123}` (replace `123` with the selected slot ID). Expect `201 Created` and `CONFIRMED`.
5. Call `GET {{baseUrl}}/api/appointments/mine` and `GET {{baseUrl}}/api/notifications` with the patient token. Log in as the doctor and admin to obtain their tokens; use them with the same notifications endpoint and `GET {{baseUrl}}/api/analytics/stats`, respectively.
6. To demonstrate conflict handling, try booking the same slot with a **different** `Idempotency-Key`; expect `409 Conflict`. Reusing the original key demonstrates a safe idempotent retry instead.

Use the gateway URL for public API calls. Do not call `/api/slots/{id}/reservations` or its confirm endpoint from Postman: these internal doctor-service endpoints are deliberately blocked at the gateway and are called by `appointment-service` through Eureka.

## Tests
```bash
mvn test                    # all modules
mvn -pl doctor-service install   # generates contract tests + the stubs jar
```
* `doctor-service/src/test/resources/contracts/*.yml` – Spring Cloud Contract (reserve, taken → 409, confirm, expired → 410, release, unbook).
* `appointment-service/.../DoctorClientContractTest` – consumer runs against WireMock stubs generated from those contracts.
* `event-contracts/appointment-created.json` – messaging contract; verified by `AppointmentEventContractTest` (producer) and `NotificationEventContractTest` (consumer, strict mapper).

## Known simplifications (mention in the report)
* JWT stored in `localStorage` (XSS trade-off); production: in-memory access token + httpOnly refresh cookie.
* Downstream services trust the `X-User-*` headers set by the gateway (internal network assumed); `auth-service` validates the JWT itself.
* Outbox gives at-least-once delivery; consumers are not de-duplicated.
* Messaging contract is a shared JSON document verified on both sides, not Spring Cloud Contract's messaging DSL.

## Troubleshooting
* Port already used: `netstat -ano | findstr :8081`. Ports: 8761 Eureka, 8080 gateway, 8081–8085 services.
* `Non-resolvable parent POM`: all `groupId`s must be `tn.medical`, run Maven from the project root.
* Contract consumer test cannot find stubs: run `mvn install` from the root (doctor-service first).
* Booking fails with 503: doctor-service not registered in Eureka yet (wait ~30 s after start).
