package com.joeun.daeyeohaeyoung.domain.rental.entity;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import jakarta.persistence.*;
import lombok.*;
import org.apache.catalina.User;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDateTime;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@Entity
@Table(name = "rentals")
@EntityListeners(AuditingEntityListener.class)
public class Rental {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

//    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private Long sellerid;


//    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "renter_id", nullable = false)
    private Long renterid;

    @Column(name = "start_at")
    private Instant startAt;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(name = "late_fee_amt", nullable = false)
    private Long lateFeeAmt;

    @Column(name = "daily_rent_amount", nullable = false)
    private Long dailyRentAmount;

    @Column(name = "total_rent_amount", nullable = false)
    private Long totalRentAmount;

    @Column(name = "damage_comp_amount", nullable = false)
    private Long damageCompAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20, nullable = false)
    private RentalStatus status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
    }

    public void markActive() { this.status = RentalStatus.ACTIVE; }
    public void markReturned() { this.status = RentalStatus.RETURNED; }
    public void markCanceled() { this.status = RentalStatus.CANCELED; }
    public void markExpired() { this.status = RentalStatus.EXPIRED; }
}