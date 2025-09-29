package com.joeun.daeyeohaeyoung.infra.fcm.port;

import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiUser;
import com.joeun.daeyeohaeyoung.domain.noti.entity.Notification;

public interface NotificationInfraService {
    void sendNotification(Notification notification, NotiUser notiUser);
}
