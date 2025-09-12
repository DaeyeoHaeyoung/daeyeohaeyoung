package com.joeun.daeyeohaeyoung.domain.item.entity;


import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "title", nullable = false, length = 200)
    private String title;               // 게시글 제목

    @Column(name = "name", nullable = false, length = 200)
    private String name;                // 제품명

    @Lob
    @Column(name = "description")
    private String description;

    @Column(name = "daily_rent_amount", nullable = false)
    private Long dailyRentAmount;

    @Column(name = "damage_comp_amount", nullable = false)
    private Long damageCompAmount;

    @Column(name = "late_fee_amt", nullable = false)
    private Long lateFeeAmt; // 일자 기준 연체료(원/일)

    @Column(name = "image_key", length = 500)
    private String imageKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ItemStatus status;

    @CreatedDate
    @Column(name = "created_at", updatable = false, nullable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
    public Item changeStatus(ItemStatus newStatus) {
        return this.toBuilder().status(newStatus).build();
    }

    public Item applyUpdate(String title, String name, String description,
                            Long dailyRentAmount, Long damageCompAmount, Long lateFeeAmt,
                            String imageKey, ItemStatus status) {
        return this.toBuilder()
                .title(title != null ? title : this.title)
                .name(name != null ? name : this.name)
                .description(description != null ? description : this.description)
                .dailyRentAmount(dailyRentAmount != null ? dailyRentAmount : this.dailyRentAmount)
                .damageCompAmount(damageCompAmount != null ? damageCompAmount : this.damageCompAmount)
                .lateFeeAmt(lateFeeAmt != null ? lateFeeAmt : this.lateFeeAmt)
                .imageKey(imageKey != null ? imageKey : this.imageKey)
                .status(status != null ? status : this.status)
                .build();
    }
}