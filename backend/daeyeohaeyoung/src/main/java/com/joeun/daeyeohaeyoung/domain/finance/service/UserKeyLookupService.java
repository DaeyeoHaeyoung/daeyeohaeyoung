package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.SsafyMemberSearchRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.SsafyMemberSearchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupResponse;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyMemberClient;
import feign.FeignException;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserKeyLookupService {

  private final SsafyMemberClient ssafyMemberClient;
  private final HeaderFactory headerFactory;   // 🔹 props 대신 HeaderFactory 사용
  private final ObjectMapper om = new ObjectMapper();

  public UserKeyLookupResponse lookup(UserKeyLookupRequest req) {
    try {
      ApiHeader h = headerFactory.memberSearchHeader();

      SsafyMemberSearchResponse res =
          ssafyMemberClient.search(
              SsafyMemberSearchRequest.builder()
                  .userId(req.getEmail())
                  .apiKey(h.getApiKey())
                  .build()
          );

      return UserKeyLookupResponse.builder()
          .userKey(res.getUserKey())
          .errorMessage(null)
          .build();

    } catch (feign.FeignException ex) {
      String errorMessage;
      try {
        String body = ex.contentUTF8();
        ObjectMapper om = new ObjectMapper();
        JsonNode node = om.readTree(body);
        // 🔹 금융망이 내려주는 "responseMessage" 그대로 사용
        errorMessage = node.path("responseMessage").asText(null);
      } catch (Exception ignore) {
        errorMessage = "Unknown error";
      }
      return UserKeyLookupResponse.builder()
          .userKey(null)
          .errorMessage(errorMessage)
          .build();

    } catch (RuntimeException ex) {
      return UserKeyLookupResponse.builder()
          .userKey(null)
          .errorMessage(ex.getMessage())
          .build();
    }
  }

}