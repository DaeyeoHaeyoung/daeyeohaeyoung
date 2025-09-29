package com.joeun.daeyeohaeyoung.domain.item.repository;


import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long> {
    //조회용
    List<Item> findByOwnerIdOrderByIdDesc(Long ownerId);
    List<Item> findByStatus(ItemStatus status);
    // 행 잠금용 (대여/상태변경 등 경쟁 방지)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Item i where i.id=:id")
    Optional<Item> findByIdForUpdate(@Param("id") Long id);

    List<Item> findByOwnerIdAndStatus(Long ownerId, ItemStatus status);

    @Query(value = """
        SELECT *
        FROM items
        WHERE id IN (:ids)
        ORDER BY FIND_IN_SET(id, :orderCsv)
        """, nativeQuery = true)
    List<Item> findAllInOrder(@Param("ids") List<Long> ids,
                              @Param("orderCsv") String orderCsv);
}