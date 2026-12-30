package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.models.TrainTicket;
import com.makemytrip.makemytrip.repositories.TrainTicketRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class TrainTicketService {

    private final TrainTicketRepository trainTicketRepository;

    public TrainTicketService(TrainTicketRepository trainTicketRepository) {
        this.trainTicketRepository = trainTicketRepository;
    }

    public TrainTicket createRequest(Booking booking, Train train) {
        TrainTicket ticket = new TrainTicket();
        ticket.setUserId(booking.getUserId());
        ticket.setBookingId(booking.getId());
        ticket.setTicketReference("TRQ-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        ticket.setTrainId(train.getId());
        ticket.setTrainNumber(train.getTrainNumber());
        ticket.setTrainName(train.getTrainName());
        ticket.setSource(train.getSource());
        ticket.setDestination(train.getDestination());
        ticket.setJourneyDate(booking.getTravelDate());
        ticket.setPassengers(booking.getPassengers());
        ticket.setLeadPassengerName(booking.getLeadPassengerName());
        ticket.setStatus("REQUESTED");
        ticket.setFare(booking.getPrice());
        return trainTicketRepository.save(ticket);
    }

    public List<TrainTicket> findForUser(String userId, Pageable pageable) {
        return trainTicketRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public Optional<TrainTicket> findForUserById(String id, String userId) {
        return trainTicketRepository.findByIdAndUserId(id, userId);
    }

    public void cancelForBooking(String bookingId) {
        trainTicketRepository.findByBookingId(bookingId).ifPresent(ticket -> {
            ticket.setStatus("CANCELLED");
            ticket.setUpdatedAt(LocalDateTime.now());
            trainTicketRepository.save(ticket);
        });
    }
}
