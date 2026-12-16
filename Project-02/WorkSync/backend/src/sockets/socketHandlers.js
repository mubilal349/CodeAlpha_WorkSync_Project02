const socketHandler = (io, socket) => {
  socket.emit("socket:connected", {
    success: true,
    userId: socket.user.id,
    message: "Connected to WorkSync real-time services.",
  });

  socket.on("disconnect", (reason) => {
    // Socket.IO automatically removes the socket from its rooms.
    if (process.env.NODE_ENV !== "production") {
      console.log(`User ${socket.user.id} disconnected: ${reason}`);
    }
  });
};

export default socketHandler;
