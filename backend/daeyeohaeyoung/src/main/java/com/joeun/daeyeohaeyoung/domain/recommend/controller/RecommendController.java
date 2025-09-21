package com.joeun.daeyeohaeyoung.domain.recommend.controller;

import com.joeun.daeyeohaeyoung.domain.recommend.dto.UserActionDto;
import com.joeun.daeyeohaeyoung.domain.recommend.service.RecommendService;
import com.joeun.daeyeohaeyoung.domain.recommend.web.RecommendCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/test/recommend")
public class RecommendController {

    private final RecommendService recommendService;

    @PostMapping("/event")
    public ApiResponse<Void> sendUserActionEvent(@RequestBody UserActionDto userActionDto) {
        recommendService.sendUserActionEvent(userActionDto);
        return ApiResponse.ok(RecommendCode.TEST_SUCCESS);
    }
}
