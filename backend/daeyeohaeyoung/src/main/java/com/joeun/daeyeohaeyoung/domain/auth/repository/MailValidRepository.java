package com.joeun.daeyeohaeyoung.domain.auth.repository;

import java.time.Duration;

public interface MailValidRepository {

    void setMailValidation(String toMail, String text, Duration duration);

    String getMailValidation(String toMail);
}
