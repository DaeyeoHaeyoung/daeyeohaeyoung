package com.joeun.daeyeohaeyoung.domain.noti.service;

import com.joeun.daeyeohaeyoung.domain.noti.dto.NotificationRequest;
import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiPayload;
import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiType;
import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiUser;
import com.joeun.daeyeohaeyoung.domain.noti.entity.Notification;
import com.joeun.daeyeohaeyoung.domain.noti.repository.NotiUserRepository;
import com.joeun.daeyeohaeyoung.domain.noti.repository.NotificationRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.infra.fcm.port.NotificationInfraService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationInfraService notificationInfraService;
    private final UserRepository userRepository;
    private final NotiUserRepository notiUserRepository;
    private final NotificationRepository notificationRepository;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendNotification(NotificationRequest request) {
        NotiType notiType = request.notiType();
        Long userId = request.userId();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + userId));

        Notification notification = Notification.builder()
                .payload(
                        NotiPayload.builder()
                                .title(notiType.getTitle())
                                .message(notiType.getMessage())
                                .build()
                )
                .user(user)
                .notiType(notiType)
                .isRead(false)
                .build();

        NotiUser notiUser = notiUserRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("NotiUser not found for userId: " + userId));
        try {
            notificationInfraService.sendNotification(notification, notiUser);
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.error("Failed to send notification to userId {}: {}", userId, e);
        }
    }

//    public List<NotificationResponse> getNotificationsByUserId(Long userId) {
//        List<Notification> notifications = notificationDomainService.findNotificationsByUserIdAndIsReadFalse(userId);
//        return notifications.stream()
//                .map(NotificationResponse::from)
//                .toList();
//    }
//
//    public void markNotificationsAsRead(Long userId, NotificationReadMarkRequest request) {
//        notificationDomainService.markAsRead(request.notificationId(), userId);
//    }
}
