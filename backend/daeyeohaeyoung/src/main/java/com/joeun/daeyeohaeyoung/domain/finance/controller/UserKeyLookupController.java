package com.joeun.daeyeohaeyoung.domain.finance.controller;

import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupResponse;
import com.joeun.daeyeohaeyoung.domain.finance.service.UserKeyLookupService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user-key")
public class UserKeyLookupController {

  private final UserKeyLookupService service;

  public UserKeyLookupController(UserKeyLookupService service) {
    this.service = service;
  }

  @PostMapping("/lookup")
  public ResponseEntity<UserKeyLookupResponse> lookup(@RequestBody @Valid UserKeyLookupRequest req) {
    return ResponseEntity.ok(service.lookup(req));
  }

}