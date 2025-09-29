package com.joeun.daeyeohaeyoung.domain.item.entity;


import jakarta.persistence.*;
import lombok.*;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class Item {

    private static final GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(), 4326);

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

    @Column(name = "image_key", length = 1024)
    private String imageKey;

    @Column(columnDefinition = "POINT SRID 4326")
    private Point location;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ItemStatus status;

    @CreatedDate
    @Column(name = "created_at", updatable = false, nullable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "max_rental_days", nullable = false)
    private Integer maxRentalDays;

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

    /** 이미지 키 저장/교체 */
    public Item attachImageKey(String key) {
        this.imageKey = key;
        return this;
    }


    /** 이미지 키 제거 */
    public Item removeImageKey() {
        this.imageKey = null;
        return this;
    }

    public boolean hasImage() {
        return this.imageKey != null && !this.imageKey.isBlank();
    }

    public Item changeStatus(ItemStatus newStatus) {
        if (newStatus != null) this.status = newStatus;
        return this;
    }

    /** 부분 수정 (null 값은 유지) — in-place 업데이트 */
    public Item applyUpdate(String title, String name, String description,
                            Long dailyRentAmount, Long damageCompAmount, Long lateFeeAmt,
                            String imageKey, ItemStatus status, Double latitude, Double longitude,
                            Integer maxRentalDays) {

        if (title != null) this.title = title;
        if (name != null) this.name = name;
        if (description != null) this.description = description;
        if (dailyRentAmount != null) this.dailyRentAmount = dailyRentAmount;
        if (damageCompAmount != null) this.damageCompAmount = damageCompAmount;
        if (lateFeeAmt != null) this.lateFeeAmt = lateFeeAmt;
        if (imageKey != null) this.imageKey = imageKey;
        if (status != null) this.status = status;
        if (latitude != null && longitude != null) this.location = createPoint(latitude, longitude);
        if (maxRentalDays != null) this.maxRentalDays = maxRentalDays;
        return this;
    }

    public Point createPoint(double lat, double lng) {
        return geometryFactory.createPoint(new Coordinate(lng, lat)); // x=lng, y=lat
    }
}