package com.joeun.daeyeohaeyoung.domain.item.repository;


import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItemRepository extends JpaRepository<Item, Long> {

    List<Item> findByOwnerIdOrderByIdDesc(Long ownerId);

    List<Item> findByStatus(ItemStatus status);
}