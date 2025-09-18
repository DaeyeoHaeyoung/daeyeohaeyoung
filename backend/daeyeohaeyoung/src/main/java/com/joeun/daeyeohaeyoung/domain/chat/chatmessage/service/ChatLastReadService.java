package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.service;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository.ChatLastReadRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Service
@RequiredArgsConstructor
public class ChatLastReadService {

    private final ChatLastReadRepository chatLastReadRepository;


}
