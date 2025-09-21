package com.joeun.daeyeohaeyoung.domain.recommend.service;

import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class VectorService {
    public void updateVectors(List<UserActionEvent> batch) {

    }
}
