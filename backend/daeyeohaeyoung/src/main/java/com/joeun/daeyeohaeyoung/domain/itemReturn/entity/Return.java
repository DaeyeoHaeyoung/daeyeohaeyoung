package com.joeun.daeyeohaeyoung.domain.itemReturn.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "returns")
public class Return{
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "rental_id", nullable = false, unique = true)
    private Long rentalId;
    @Column(name = "return_qr_id")
    private Long returnQrId;
    @Column(name = "returned_at")
    private LocalDateTime returnedAt;
    @Column(name = "late_fee_total")
    private Long lateFeeTotal;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
