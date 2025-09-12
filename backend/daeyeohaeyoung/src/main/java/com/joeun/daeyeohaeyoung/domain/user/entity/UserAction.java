package com.joeun.daeyeohaeyoung.domain.user.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_action")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Getter
public class UserAction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "item_id", nullable = false)
    private Long itemId;

    @Column(name = "action_type", nullable = false)
    private ActionType actionType;

    @Column(name = "action_value")
    private String actionValue;

    @Column(name = "timestamp", nullable = false, updatable = false)
    private LocalDateTime timestamp;

    @Builder
    public UserAction(User user, Long itemId, ActionType actionType, String actionValue) {
        this.user = user;
        this.itemId = itemId;
        this.actionType = actionType;
        this.actionValue = actionValue;
        this.timestamp = LocalDateTime.now();
    }
}
