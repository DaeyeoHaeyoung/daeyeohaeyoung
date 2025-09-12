package com.joeun.daeyeohaeyoung.domain.user.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "user_region")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Getter
public class UserRegion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "sido", nullable = false)
    private String sido;

    @Column(name = "gugun", nullable = false)
    private String gugun;

    @Column(name = "dong", nullable = false)
    private String dong;

    @Column(name = "lat", nullable = false, precision = 10, scale = 7)
    private BigDecimal lat;

    @Column(name = "lng", nullable = false, precision = 10, scale = 7)
    private BigDecimal lng;

    @Builder
    public UserRegion(User user, String sido, String gugun, String dong, BigDecimal lat, BigDecimal lng) {
        this.user = user;
        this.sido = sido;
        this.gugun = gugun;
        this.dong = dong;
        this.lat = lat;
        this.lng = lng;
    }
}
