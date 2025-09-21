package com.joeun.daeyeohaeyoung.domain.recommend.service;

import com.joeun.daeyeohaeyoung.domain.recommend.dto.UserActionDto;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RecommendService {

    private final ApplicationEventPublisher publisher;

    public void sendUserActionEvent(UserActionDto userActionDto) {
        UserActionEvent event = UserActionEvent.builder()
                .actionType(userActionDto.actionType())
                .actionValue(userActionDto.actionValue())
                .itemId(userActionDto.itemId())
                .userId(userActionDto.userId())
                .build();

        publisher.publishEvent(event);
    }
}
