package com.joeun.daeyeohaeyoung.global.web.wrappers.user;

import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponseWrapper;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(name = "ValidEmailResponseWrapper")
public class ValidEmailResponseWrapper extends ApiResponseWrapper<ValidEmailResponse> {
    public ValidEmailResponseWrapper() {
        super("SUCCESS", "성공적으로 처리되었습니다.", new ValidEmailResponse(true));
    }
}
