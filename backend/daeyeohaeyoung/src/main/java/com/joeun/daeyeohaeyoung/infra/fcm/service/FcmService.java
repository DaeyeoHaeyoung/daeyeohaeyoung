package com.joeun.daeyeohaeyoung.infra.fcm.service;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.Message;
import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiUser;
import com.joeun.daeyeohaeyoung.domain.noti.entity.Notification;
import com.joeun.daeyeohaeyoung.infra.fcm.port.NotificationInfraService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class FcmService implements NotificationInfraService {

    @Override
    public void sendNotification(Notification notification, NotiUser notiUser) {
        Message message = Message.builder()
                .setToken(notiUser.getDeviceInfo().getToken())
                .putData("title", notification.getPayload().getTitle())
                .putData("body", notification.getPayload().getMessage())
                .build();

        try {
            String response = FirebaseMessaging.getInstance()
                    .send(message);
            log.info("Successfully sent message: {}", response);
        } catch (Exception e) {
            log.error("Error sending FCM message: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to send notification", e);
        }

    }
}
