
1. What is the Node.js Event Loop?
   The single-threaded coordinator that allows Node.js to perform non-blocking
   asynchronous I/O by polling phase queues (Timers, Pending, Poll, Check,
   Close) and pushing ready callbacks to the V8 Call Stack once it is empty.

2. What is Libuv and What Role Does It Play in Node.js?
   A cross-platform C library that implements the Event Loop, abstracts OS
   async networking APIs (IOCP, epoll, kqueue), and manages the Thread Pool.

3. How Does Node.js Handle Asynchronous Operations Under the Hood?
   JS calls async API -> V8 delegates to Libuv via C++ bindings -> Libuv hands
   network I/O to OS kernel or file/crypto/DNS work to the Thread Pool -> on
   completion, callback enters Event Queue -> Event Loop pushes it to Call Stack.

4. Difference Between Call Stack, Event Queue, and Event Loop:
   - Call Stack (LIFO): Executes synchronous JS functions one frame at a time.
   - Event Queue (FIFO): Holds completed async callbacks waiting to run.
   - Event Loop: Bridges the two—moves queued callbacks to the Call Stack when
     the stack becomes empty.

5. What is the Node.js Thread Pool and How to Set the Thread Pool Size?
   A pool of background Libuv worker threads (default: 4, max: 1024) handling
   fs I/O, dns.lookup, crypto, and zlib. Configure via UV_THREADPOOL_SIZE:
     - PowerShell: $env:UV_THREADPOOL_SIZE=8; node index.js
     - Linux/macOS: UV_THREADPOOL_SIZE=8 node index.js
     - Top of entry script: process.env.UV_THREADPOOL_SIZE = "8";

6. How Does Node.js Handle Blocking and Non-Blocking Code Execution?
   - Blocking (e.g., fs.readFileSync, heavy CPU loops) occupies the Call Stack
     and stalls the Event Loop from serving other requests.
   - Non-Blocking (e.g., fs.promises.readFile) offloads I/O to Libuv and frees
     the main thread immediately so other requests run concurrently.