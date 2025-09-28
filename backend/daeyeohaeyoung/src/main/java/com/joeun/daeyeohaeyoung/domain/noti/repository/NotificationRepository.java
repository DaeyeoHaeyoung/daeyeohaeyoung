package com.joeun.daeyeohaeyoung.domain.noti.repository;

import com.joeun.daeyeohaeyoung.domain.noti.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserId(Long userId);

    List<Notification> findNotificationsByUserIdAndIsReadFalse(Long userId);
}