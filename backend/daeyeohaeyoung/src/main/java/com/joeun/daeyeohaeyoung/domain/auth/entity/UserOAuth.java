package com.joeun.daeyeohaeyoung.domain.auth.entity;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.global.domain.BaseEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "user_oauth")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Getter
public class UserOAuth extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private User user;

    @Column(name = "provider", nullable = false)
    private OAuthProvider provider;

    @Column(name = "sub", nullable = false, unique = true)
    private String sub;

    @Builder
    public UserOAuth(Long id, User user, OAuthProvider provider, String sub) {
        this.id = id;
        this.user = user;
        this.provider = provider;
        this.sub = sub;
    }
}
