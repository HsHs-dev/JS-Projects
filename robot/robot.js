const roads = [
  "Alice's House-Bob's House",   "Alice's House-Cabin",
  "Alice's House-Post Office",   "Bob's House-Town Hall",
  "Daria's House-Ernie's House", "Daria's House-Town Hall",
  "Ernie's House-Grete's House", "Grete's House-Farm",
  "Grete's House-Shop",          "Marketplace-Farm",
  "Marketplace-Post Office",     "Marketplace-Shop",
  "Marketplace-Town Hall",       "Shop-Town Hall"
];

// create a graph out of an array of roads
// each vertex has an array of edges connected to 
// other roads. i.e. {{from: to1, to2, ...}, {}, ...}
function buildGraph(edges) {

  let graph = Object.create(null)

  function addEdge(from, to) {
    if (from in graph) {
      graph[from].push(to)
    } else {
      graph[from] = [to]
    }
  }

  for (let [from, to] of edges.map(r => r.split('-'))) {
    addEdge(from, to)
    addEdge(to, from)
  }

  return graph
}

const roadGraph = buildGraph(roads)

class VillageState {

  constructor(place, parcels) {
    this.place = place
    this.parcels = parcels
  }

  move(destination) {
    if (!roadGraph[this.place].includes(destination)) {
      return this
    } else {
      let parcels = this.parcels.map(p => {
        if (p.place !== this.place) return p
        return {place: destination, address: p.address}
      }).filter(p => p.place !== p.address)
      return new VillageState(destination, parcels)
    }
  }

}

// let first = new VillageState(
//   "Post Office",
//   [{place: "Post Office", address: "Alice's House"}]
// );
// let next = first.move("Alice's House");

function runRobot(state, robot, memory) {
  for (turn = 0;; turn++) {
    if (state.parcels.length === 0) {
      console.log(`Done in ${turn} turns`)
      break
    }
    let action = robot(state, memory)
    state = state.move(action.direction)
    memory = action.memory
    console.log(`Moved to ${action.direction}`)
  }
}

function randomPick(arr) {
  let choice = Math.floor(Math.random() * arr.length)
  return arr[choice]
}

function randomRobot(state, memory) {
  return {direction: randomPick(roadGraph[state.place])}
}

function routeRobot(state, memory) {
  if (memory.length === 0) {
    memory = mailRoute
  }
  return {direction: memory[0], memory: memory.slice(1)}
}

VillageState.random = function(parcelCount = 5) {
  let parcels = []
  for (let i = 0; i < parcelCount; i++) {
    let address = randomPick(Object.keys(roadGraph))
    let place
    do {
      place = randomPick(Object.keys(roadGraph))
    } while (place === address)
    parcels.push({ place, address })
  }
  return new VillageState("Post Office", parcels)
}

// robot runs randomly
// runRobot(VillageState.random(), randomRobot)

const mailRoute = [
  "Alice's House", "Cabin", "Alice's House", "Bob's House",
  "Town Hall", "Daria's House", "Ernie's House",
  "Grete's House", "Shop", "Grete's House", "Farm",
  "Marketplace", "Post Office"
];

// robot runs using mailRoute (more efficient)
// runRobot(VillageState.random(), routeRobot, [])

function findRoute(graph, from, to) {
  let work = [{at: from, route: []}]
  for (let i = 0; i < work.length; i++) {
    let {at, route} = work[i]
    for (let place of graph[at]) {
      if (place === to) return route.concat(place)
      if (!work.some(w => w.at === place)) {
        work.push({at: place, route: route.concat(place)})
      }
    }
  }
}

function goalOrientedRobot({place, parcels}, route) {
  if (route.length === 0) {
    let parcel = parcels[0]
    if (parcel.place !== place) {
      route = findRoute(roadGraph, place, parcel.place)
    } else {
      route = findRoute(roadGraph, place, parcel.address)
    }
  }

  return {direction: route[0], memory: route.slice(1)}
}

function yourRobot({place, parcels}, route) {

  if (route.length === 0) {

    //compute rotues
    let pickUpRoutes = []
    for (let parcel of parcels) {
      if (parcel.place !== place) {
        pickUpRoutes.push(findRoute(roadGraph, place, parcel.place))
      }
    }
    pickUpRoutes.sort((a, b) => a.length - b.length)

    let deliverRoutes = []
    for (let parcel of parcels) {
      if (parcel.place === place) {
        deliverRoutes.push(findRoute(roadGraph, place, parcel.address))
      }
    }
    deliverRoutes.sort((a, b) => a.length - b.length)

    let routes = [...pickUpRoutes, ...deliverRoutes]
    route = routes[0]
  }

  return {direction: route[0], memory: route.slice(1)}
}

function lazyRobot({place, parcels}, route) {
  if (route.length == 0) {
    // Describe a route for every parcel
    let routes = parcels.map(parcel => {
      if (parcel.place != place) {
        return {route: findRoute(roadGraph, place, parcel.place),
                pickUp: true};
      } else {
        return {route: findRoute(roadGraph, place, parcel.address),
                pickUp: false};
      }
    });

    // This determines the precedence a route gets when choosing.
    // Route length counts negatively, routes that pick up a package
    // get a small bonus.
    function score({route, pickUp}) {
      return (pickUp ? 0.5 : 0) - route.length;
    }
    route = routes.reduce((a, b) => score(a) > score(b) ? a : b).route;
  }

  return {direction: route[0], memory: route.slice(1)};
}

// robot runs using findRoute, graph search function that uses BFS
// runRobot(VillageState.random(), goalOrientedRobot, [])

function stepsPerTask(state, robot, memory) {
  for (let turn = 0;; turn++) {
    if (state.parcels.length === 0) return turn
    let action = robot(state, memory)
    state = state.move(action.direction)
    memory = action.memory
  }
}

function compareRobots(robot1, memory1, robot2, memory2) {
  const numOfTasks = 100

  let total1 = 0, total2 = 0
  for (let i = 0; i < 100; i++) {
    let tasks = VillageState.random(numOfTasks)
    total1 += stepsPerTask(tasks, robot1, memory1)
    total2 += stepsPerTask(tasks, robot2, memory2)
  }

  console.log(`Robot1 took ${total1 / numOfTasks} steps per task`)
  console.log(`Robot2 took ${total2 / numOfTasks} steps per task`)
}

// MY ROBOT IS BETTER THAN THE LAZY ROBOT!
compareRobots(yourRobot, [], lazyRobot, []);