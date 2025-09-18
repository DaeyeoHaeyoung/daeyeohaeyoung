package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.SsafyMemberSearchRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.SsafyMemberSearchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
    name = "ssafyMemberClient",
    url = "${ssafy.base-url}",
    path = "${ssafy.prefix.member}",
    configuration = com.joeun.daeyeohaeyoung.global.config.FeignConfig.class
)
public interface SsafyMemberClient {

  // prefix + path 조합 (placeholder 기본값 지원)
  @PostMapping("${ssafy.paths.member.search:/search}")
  SsafyMemberSearchResponse search(@RequestBody SsafyMemberSearchRequest request);
}