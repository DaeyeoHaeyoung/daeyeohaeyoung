package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import feign.Response;
import feign.Util;
import feign.codec.ErrorDecoder;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class SsafyErrorDecoder implements ErrorDecoder {

  private final ErrorDecoder defaultDecoder = new Default();

  @Override
  public Exception decode(String methodKey, Response response) {
    try {
      String body = response.body() != null
          ? Util.toString(response.body().asReader(StandardCharsets.UTF_8))
          : "";
      // SSAFY 표준 에러 응답(JSON) 파싱해서 커스텀 예외로 변환 가능
      // return new RuntimeException("SSAFY API Error: " + response.status() + " - " + body);

      return feign.FeignException.errorStatus(methodKey, response);
    } catch (IOException e) {
      return defaultDecoder.decode(methodKey, response);
    }
  }
}