# Database ER Diagram

```mermaid
erDiagram
  Role ||--o{ User : assigns
  User ||--o| CustomerProfile : has
  User ||--o| StaffProfile : has
  CustomerProfile ||--o{ Appointment : books
  StaffProfile ||--o{ Appointment : serves
  StaffProfile ||--o{ StaffAvailability : defines
  ServiceCategory ||--o{ Service : contains
  Appointment ||--o{ AppointmentService : includes
  Service ||--o{ AppointmentService : included_in
  Appointment ||--o| Payment : paid_by
  CustomerProfile ||--o{ CustomerMembership : owns
  Membership ||--o{ CustomerMembership : grants
  CustomerProfile ||--o{ Review : writes
  CustomerProfile ||--o{ LoyaltyPoint : earns
  User ||--o{ Notification : receives
```
