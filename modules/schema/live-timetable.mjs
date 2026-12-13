import utils from '../../utils.mjs'
import allRouteStops from '../../additional-data/metro-data/metro-routes.json' with { type: 'json' }
import metroTypes from '../../additional-data/metro-tracker/metro-types.json' with { type: 'json' }
import { getNonDSTMinutesPastMidnight, isDSTChange } from '../dst/dst.mjs'

const clone = o => JSON.parse(JSON.stringify(o))

export class TimetableStop {

  #operationDay

  #stopName
  #suburb
  #stopNumber
  #stopGTFSID

  #schArrivalTime
  #estArrivalTime

  #schDepartureTime
  #estDepartureTime

  #platform
  #cancelled = false
  #additional = false

  #allowPickup = true
  #allowDropoff = true

  #track
  #express

  #stopDistance
  
  delayChanged = false

  constructor(operationDayMoment,
    stopName,
    suburb,
    stopNumber,
    stopGTFSID,
    scheduledDepartureTime,
    estimatedDepartureTime, {
      scheduledArrivalTime,
      estimatedArrivalTime,
      platform,
      cancelled,
      additional,
      allowPickup,
      allowDropoff,
      track,
      express,
      stopDistance
    }
  ) {
    this.#operationDay = operationDayMoment
    this.#stopName = stopName
    this.#suburb = suburb
    this.#stopNumber = stopNumber
    this.#stopGTFSID = stopGTFSID
    this.scheduledDepartureTime = utils.parseTime(scheduledDepartureTime)
    if (estimatedDepartureTime) this.estimatedDepartureTime = utils.parseTime(estimatedDepartureTime)

    if (scheduledArrivalTime) this.#schArrivalTime = utils.parseTime(scheduledArrivalTime)
    if (estimatedArrivalTime) this.#estArrivalTime = utils.parseTime(estimatedArrivalTime)

    if (typeof stopDistance !== 'undefined') this.#stopDistance = stopDistance
    if (platform) this.#platform = platform
    if (cancelled) this.#cancelled = cancelled
    if (additional) this.#additional = additional
    if (typeof allowPickup !== 'undefined') this.#allowPickup = allowPickup
    if (typeof allowDropoff !== 'undefined') this.#allowDropoff = allowDropoff

    if (typeof track !== 'undefined') this.#track = track
    if (typeof express !== 'undefined') this.#express = express
  }

  get stopName() { return this.#stopName }
  get suburb() { return this.#suburb }
  get stopNumber() { return this.#stopNumber }
  get stopGTFSID() { return this.#stopGTFSID }
  get platform() { return this.#platform }
  get cancelled() { return this.#cancelled }
  get additional() { return this.#additional }
  get stopDistance() { return this.#stopDistance }

  get track() { return this.#track || null }
  get express() { return this.#express || false }

  get scheduledDepartureTime() { return this.#schDepartureTime.clone() }
  get estimatedDepartureTime() { return this.#estDepartureTime ? this.#estDepartureTime.clone() : null }

  get scheduledArrivalTime() { return this.#schArrivalTime ? this.#schArrivalTime.clone() : this.scheduledDepartureTime }
  get estimatedArrivalTime() { return this.#estArrivalTime ? this.#estArrivalTime.clone() : null }

  get actualDepartureTime() { return this.estimatedDepartureTime || this.scheduledDepartureTime }

  get delay() { return this.actualDepartureTime.diff(this.scheduledDepartureTime) }
  set delay(delay) {
    this.estimatedDepartureTime = this.scheduledDepartureTime.add(delay)
  }

  set scheduledDepartureTime(scheduledDepartureTime) {
    this.#schDepartureTime = utils.parseTime(scheduledDepartureTime)
  }

  set estimatedDepartureTime(estimatedDepartureTime) {
    if (estimatedDepartureTime) {
      this.#estDepartureTime = utils.parseTime(estimatedDepartureTime)
    } else {
      this.#estDepartureTime = null
    }
  }

  set scheduledArrivalTime(scheduledArrivalTime) {
    this.#schArrivalTime = utils.parseTime(scheduledArrivalTime)
  }

  set estimatedArrivalTime(estimatedArrivalTime) {
    if (estimatedArrivalTime) {
      this.#estArrivalTime = utils.parseTime(estimatedArrivalTime)
    } else {
      this.#estArrivalTime = null
    }
  }

  set platform(platform) { this.#platform = platform }
  set cancelled(cancelled) { this.#cancelled = cancelled }
  set additional(additional) { this.#additional = additional }

  get arrivalTime() { return this.#schArrivalTime ? utils.formatHHMM(this.#schArrivalTime) : this.departureTime }
  get ptArrivalTime() { return this.#schArrivalTime ? utils.formatPTHHMMForOpDay(this.#schArrivalTime, this.#operationDay) : this.ptDepartureTime }
  get arrivalTimeMinutes() { return this.#schArrivalTime ? this.#schArrivalTime.diff(this.#operationDay, 'minutes') : this.departureTimeMinutes }

  get departureTime() { return utils.formatHHMM(this.#schDepartureTime) }
  get ptDepartureTime() { return utils.formatPTHHMMForOpDay(this.#schDepartureTime, this.#operationDay) }
  get departureTimeMinutes() { return this.#schDepartureTime.diff(this.#operationDay, 'minutes') }

  get allowDropoff() { return this.#allowDropoff }
  get allowPickup() { return this.#allowPickup }

  set allowDropoff(dropoff) { this.#allowDropoff = dropoff }
  set allowPickup(pickup) { this.#allowPickup = pickup }

  toDatabase() {
    let returnData = {
      stopName: this.#stopName,
      stopNumber: this.#stopNumber,
      suburb: this.#suburb,
      stopGTFSID: this.#stopGTFSID,
      arrivalTime: this.arrivalTime,
      arrivalTimeMinutes: this.arrivalTimeMinutes,
      departureTime: this.departureTime,
      departureTimeMinutes: this.departureTimeMinutes,

      estimatedArrivalTime: this.#estArrivalTime ? this.estimatedArrivalTime.toISOString() : null,
      scheduledArrivalTime: (this.scheduledArrivalTime || this.scheduledDepartureTime).toISOString(),

      estimatedDepartureTime: this.#estDepartureTime ? this.estimatedDepartureTime.toISOString() : null,
      scheduledDepartureTime: this.scheduledDepartureTime.toISOString(),
      scheduledDepartureTimeMS: +this.scheduledDepartureTime,
      actualDepartureTimeMS: +this.actualDepartureTime,

      platform: this.#platform,
      cancelled: this.#cancelled,
      additional: this.#additional,
      stopConditions: {
        pickup: this.#allowPickup ? 0 : 1,
        dropoff: this.allowDropoff ? 0 : 1
      },
    }

    if (typeof this.#track !== 'undefined') returnData.track = this.#track
    if (typeof this.#express !== 'undefined') returnData.express = this.#express
    if (typeof this.#stopDistance !== 'undefined') returnData.stopDistance = this.#stopDistance

    return returnData
  }

}

export class LiveTimetable {

  #mode
  #operationDay
  #routeGTFSID
  #routeName
  #routeNumber
  #tripID
  #shapeID
  #block
  #gtfsDirection
  
  #isRRB
  #runID
  #direction

  _vehicleForced = false
  _vehicle

  _vehicleCars

  #location

  #stops = []

  #formedBy
  #forming

  logChanges = true
  changes = []
  newChanges = []

  #cancelled = false
  #additional = false

  #dataSource
  #circular
  #headsign
  #lastUpdated

  #originalOrigin
  #originalDestination
  #originalDepTime
  #originalArrTime

  #flags = {}

  constructor(mode, operationDays, routeName, routeNumber, routeGTFSID, tripID, block, lastUpdated) {
    this.#mode = mode
    this.#operationDay = utils.parseDate(operationDays).startOf('day')
    this.#routeName = routeName
    this.#routeNumber = routeNumber
    this.#routeGTFSID = routeGTFSID
    this.#tripID = tripID
    this.#block = block
    this.#lastUpdated = lastUpdated || +new Date()
  }

  get mode() { return this.#mode }
  get routeGTFSID() { return this.#routeGTFSID }
  get routeName() { return this.#routeName }
  get routeNumber() { return this.#routeNumber }
  get operationDay() { return utils.getYYYYMMDD(this.#operationDay) }
  get operationDayMoment() { return this.#operationDay.clone() }
  get tripID() { return this.#tripID }
  get shapeID() { return this.#shapeID }
  get block() { return this.#block }
  get direction() { return this.#direction }
  get runID() { return this.#runID }
  get circular() { return this.#circular }
  get headsign() { return this.#headsign }
  get lastUpdated() { return new Date(this.#lastUpdated) }
  get gtfsDirection() { return this.#gtfsDirection }

  get vehicle() {
    if (this._vehicle) {
      let returnData = {
        size: this._vehicle.size,
        type: this._vehicle.type,
        consist: this._vehicle.consist,
      }
      if (this._vehicle.icon) returnData.icon = this._vehicle.icon
      if (this._vehicle.forced) returnData.forced = this._vehicle.forced
      if (this._vehicle.variant) returnData.variant = this._vehicle.variant
      return returnData
    }
    return null
  }

  isWithinDSTDangerTime() {
    if (isDSTChange(this.#operationDay)) { // Sunday
      // Trip starts before 4am
      return getNonDSTMinutesPastMidnight(this.stops[0].scheduledDepartureTime) < 4 * 60
    } else if (isDSTChange(this.#operationDay.clone().add(1, 'day')) && this.stops[0].departureTimeMinutes > 1440) { // Saturday
      return getNonDSTMinutesPastMidnight(this.stops[0].scheduledDepartureTime) < 4 * 60
    }

    return false
  }

  getVariant(rawVariants) {
    let variants = Array.from(new Set(rawVariants.filter(Boolean)).values())
    return variants.length === 1 ? variants[0] : variants.length > 1 ? 'Mixed' : undefined
  }

  setConsist(fullConsist, forceUpdate) {
    if (!fullConsist) return
    if (fullConsist instanceof Array && !(fullConsist[0] instanceof Array)) fullConsist = [ fullConsist ]

    const consist = fullConsist ? fullConsist.reduce((acc, e) => acc.concat(e), []) : []
    if (this._vehicle) {
      const originalConsist = this._vehicle.consist.reduce((acc, e) => acc.concat(e), [])
      if (consist.join('-') === originalConsist.join('-')) return
    }

    const oldVal = this._vehicle ? { ...this._vehicle } : null
    if (!this._vehicle) {
      const newVal = {
        size: consist.length,
        type: 'Unknown',
        consist: fullConsist.slice(0)
      }

      this._vehicle = newVal
      this.addChange({
        type: 'veh-change',
        oldVal,
        newVal
      })

      return
    }
  }

  set consist(consist) {
    this.setConsist(consist, false)
  }

  set forcedVehicle(vehicle) {
    let oldVal = this._vehicle ? { ...this._vehicle, consist: this._vehicle.consist.slice(0) } : null
    if (vehicle.consist && !vehicle.type && !vehicle.size) {
      this.setConsist(vehicle.consist, true)
      this._vehicle.forced = true
    } else {
      this._vehicle = {
        size: vehicle.size,
        type: vehicle.type,
        consist: vehicle.consist,
        forced: true
      }
    }

    this._vehicleForced = true
    if (vehicle.icon) this._vehicle.icon = vehicle.icon

    let newVal = { ...this._vehicle, consist: this._vehicle.consist.slice(0) }
    this.addChange({
      type: 'veh-change',
      oldVal,
      newVal
    })
  }

  set location(location) {
    if (this.#location && this.location.timestamp > location.timestamp) return

    this.#location = {
      timestamp: location.timestamp,
      location: {
        type: 'Point',
        coordinates: [ location.longitude, location.latitude ]
      },
      bearing: location.bearing || null
    }
  }
  get location() { return this.#location }

  set gtfsDirection(direction) { this.#gtfsDirection = direction }
  set direction(direction) { this.#direction = direction }
  set runID(runID) { this.#runID = runID }
  set isRRB(isRRB) { this.#isRRB = isRRB }
  set cancelled(cancelled) {
    if (typeof cancelled === 'undefined') return
    if (cancelled !== this.#cancelled) {
      this.addChange({
        type: 'trip-cancelled',
        oldVal: this.cancelled,
        newVal: cancelled
      })
    }
    this.#cancelled = cancelled
  }
  set additional(additional) { this.#additional = additional }
  set circular(circular) { this.#circular = circular }
  set headsign(headsign) { this.#headsign = headsign }
  set lastUpdated(lastUpdated) { this.#lastUpdated = +lastUpdated }

  get stops() { return this.#stops }

  get origin() { return this.#stops[0].stopName }
  get destination() { return this.#stops[this.#stops.length - 1].stopName }
  
  get departureTime() { return this.#stops[0].ptDepartureTime }
  get destinationArrivalTime() { return this.#stops[this.#stops.length - 1].ptArrivalTime }

  get formedBy() { return this.#formedBy }
  get forming() { return this.#forming }
  
  get flags() { return this.#flags }

  setModificationSource(source) { this.#dataSource = source }

  set formedBy(formedBy) {
    if (formedBy !== this.#formedBy) {
      this.addChange({
        type: 'formedby-change',
        oldVal: this.#formedBy,
        newVal: formedBy
      })
    }
    this.#formedBy = formedBy
  }
  set forming(forming) {
    if (forming !== this.#forming) {
      this.addChange({
        type: 'forming-change',
        oldVal: this.#forming,
        newVal: forming
      })
    }
    this.#forming = forming
  }

  get isRRB() { return this.#isRRB }
  get cancelled() { return this.#cancelled }
  get additional() { return this.#additional }

  static fromDatabase(timetable) {
    let parsers = [ MetroLiveTimetable, BusLiveTimetable, VLineLiveTimetable, LiveTimetable ]
    for (let parser of parsers) if (parser.canProcessDBTrip(timetable)) return parser._fromDatabase(timetable)
  }

  static _fromDatabase(timetable) {
    let timetableInstance = new this(
      timetable.mode,
      timetable.operationDays,
      timetable.routeName,
      timetable.routeNumber,
      timetable.routeGTFSID,
      timetable.tripID,
      timetable.block,
      timetable.lastUpdated
    )

    if (timetable.shapeID) timetableInstance.#shapeID = timetable.shapeID
    if (timetable.direction) timetableInstance.#direction = timetable.direction
    if (timetable.runID) timetableInstance.#runID = timetable.runID
    if (timetable.cancelled) timetableInstance.#cancelled = timetable.cancelled
    if (timetable.additional) timetableInstance.#additional = timetable.additional
    if (timetable.circular) timetableInstance.#circular = timetable.circular
    if (timetable.headsign) timetableInstance.#headsign = timetable.headsign
    if (timetable.vehicle) {
      timetableInstance._vehicle = timetable.vehicle
      timetableInstance._vehicleForced = timetable.vehicle.forced || false
    }
    if (typeof timetable.gtfsDirection !== 'undefined') timetableInstance.#gtfsDirection = timetable.gtfsDirection
    if (typeof timetable.flags !== 'undefined') timetableInstance.#flags = clone(timetable.flags)

    for (let stopData of timetable.stopTimings || []) {
      let stop = new TimetableStop(
        timetableInstance.operationDayMoment,
        stopData.stopName,
        stopData.suburb,
        stopData.stopNumber,
        stopData.stopGTFSID,
        stopData.scheduledDepartureTime,
        stopData.estimatedDepartureTime,
        {
          ...(stopData.scheduledArrivalTime ? { scheduledArrivalTime: stopData.scheduledArrivalTime } : {}),
          ...(stopData.estimatedArrivalTime ? { estimatedArrivalTime: stopData.estimatedArrivalTime } : {}),
          platform: stopData.platform,
          cancelled: stopData.cancelled,
          additional: stopData.additional,
          allowPickup: stopData.stopConditions ? stopData.stopConditions.pickup === 0 : true,
          allowDropoff: stopData.stopConditions ? stopData.stopConditions.dropoff === 0 : true,
          track: stopData.track,
          express: stopData.express,
          stopDistance: typeof stopData.stopDistance !== 'undefined' ? parseFloat(stopData.stopDistance) : undefined
        }
      )

      timetableInstance.#stops.push(stop)
    }

    if (timetable.formedBy) timetableInstance.#formedBy = timetable.formedBy
    if (timetable.forming) timetableInstance.#forming = timetable.forming
    if (typeof timetable.isRailReplacementBus !== 'undefined') timetableInstance.#isRRB = timetable.isRailReplacementBus
    if (timetable.changes) timetableInstance.changes = timetable.changes

    timetableInstance.#originalOrigin = timetable.origin
    timetableInstance.#originalDestination = timetable.destination
    timetableInstance.#originalDepTime = timetable.departureTime
    timetableInstance.#originalArrTime = timetable.destinationArrivalTime

    return timetableInstance
  }

  getDBKey() {
    return {
      mode: this.#mode,
      operationDays: this.operationDay,
      runID: this.#runID
    }
  }

  toDatabase() {
    // TODO: Create a skeleton trip subclass?
    const origin = this.#stops.length ? this.origin : this.#originalOrigin
    const destination = this.#stops.length ? this.destination : this.#originalDestination
    const departureTime = this.#stops.length ? this.departureTime : this.#originalDepTime
    const destinationArrivalTime = this.#stops.length ? this.destinationArrivalTime : this.#originalArrTime

    let returnData = {
      mode: this.#mode,
      routeGTFSID: this.#routeGTFSID,
      operationDays: this.operationDay,
      tripID: this.#tripID,
      shapeID: this.#shapeID,
      block: this.#block,
      gtfsDirection: this.#gtfsDirection,
      runID: this.#runID,
      isRailReplacementBus: this.#isRRB,
      vehicle: this._vehicle,
      direction: this.#direction,
      routeName: this.#routeName,
      routeNumber: this.#routeNumber,
      origin,
      destination,
      departureTime,
      destinationArrivalTime,
      formedBy: this.#formedBy,
      forming: this.#forming,
      changes: this.changes,
      cancelled: this.#cancelled,
      additional: this.#additional,
      lastUpdated: this.#lastUpdated
    }

    if (this.#stops.length) returnData.stopTimings = this.#stops.map(stop => stop.toDatabase())

    if (typeof this.#circular !== 'undefined') returnData.circular = this.#circular
    if (typeof this.#headsign !== 'undefined') returnData.headsign = this.#headsign
    if (Object.keys(this.#flags).length > 0) returnData.flags = this.#flags

    return returnData
  }

  getTrackerDatabaseKey() {
    if (!this._vehicle) return null
    return {
      date: this.operationDay,
      runID: this.#runID
    }
  }

  getLocationDatabaseKeyValues() {
    if (!this._vehicle || !this.location) return []

    // TODO: Temporary transition period for mix of array and non-array vehicle data
    return this._vehicle.consist.map(veh => ({
      key: {
        consist: veh instanceof Array ? veh[0] : veh
      },
      value: {
        consist: veh instanceof Array ? veh : [ veh ],
        ...this.location
      },
      trip: this
    }))
  }

  _getUpdatedOriginDest() {
    if (!this.stops.length) {
      const origin = this.#originalOrigin
      const destination = this.#originalDestination
      const departureTime = this.#originalDepTime
      const destinationArrivalTime = this.#originalArrTime
      return { origin, destination, departureTime, destinationArrivalTime }
    }

    const origin = this.stops.find(stop => !stop.cancelled)
    const destination = this.stops.findLast(stop => !stop.cancelled)

    let originStop, departureTime, destinationStop, destinationArrivalTime

    if (!origin || !destination || (origin === destination)) {
      originStop = this.origin
      departureTime = this.departureTime
      destinationStop = this.destination
      destinationArrivalTime = this.destinationArrivalTime
    } else {
      originStop = origin.stopName
      departureTime = origin.ptDepartureTime
      destinationStop = destination.stopName
      destinationArrivalTime = destination.ptArrivalTime
    }

    return {
      origin: originStop,
      destination: destinationStop,
      departureTime,
      destinationArrivalTime
    }
  }

  toTrackerDatabase() {
    if (!this._vehicle) return null

    let {
      origin,
      destination,
      departureTime,
      destinationArrivalTime
    } = this._getUpdatedOriginDest()

    let returnData = {
      date: this.operationDay,
      routeGTFSID: this.routeGTFSID,
      routeName: this.routeName,
      runID: this.#runID,
      origin: origin.slice(0, -16),
      destination: destination.slice(0, -16),
      departureTime,
      destinationArrivalTime,
      consist: this._vehicle.consist.reduce((acc, e) => acc.concat(e), [])
    }

    if (this._vehicleForced) {
      returnData.forced = true
      if (this._vehicle.icon) returnData.icon = this._vehicle.icon
      if (this._vehicle.size) returnData.size = this._vehicle.size
    }
    return returnData
  }

  #sortStopsByTimetable() {
    return this.#stops = this.#stops.sort((a, b) => a.scheduledDepartureTime - b.scheduledDepartureTime)
  }

  sortStops() {
    let routeStops = allRouteStops[this.#routeName]
    if (!routeStops) return this.#sortStopsByTimetable()

    let hasMissingStop = false
    let stopIndexes = this.#stops.reduce((acc, stop) => {
      let index = routeStops.indexOf(stop.stopName.slice(0, -16))
      if (index === -1) hasMissingStop = true
      acc[stop.stopName] = index
      return acc
    }, {})

    if (hasMissingStop) return this.#sortStopsByTimetable()

    let isUp = this.#direction === 'Up'
    if (isUp) {
      this.#stops.sort((prev, next) => {
        return stopIndexes[prev.stopName] - stopIndexes[next.stopName]
      })
    } else {
      this.#stops.sort((prev, next) => {
        return stopIndexes[next.stopName] - stopIndexes[prev.stopName]
      })
    }
  }

  getStopNames() {
    return this.#stops.map(stop => stop.stopName)
  }

  addChange(data) {
    let change = {
      ...data,
      timestamp: new Date(),
      source: this.#dataSource
    }
    if (this.logChanges) this.changes.push(change)
    this.newChanges.push(change)
  }

  updateStopByName(stopName, stopData, { prefSchTime, visitNum } = {}) {
    let matchingStops = this.#stops.filter(stop => {
      if (prefSchTime) {
        let prefISOTime = utils.parseTime(prefSchTime).toISOString()
        let stopISOTime = stop.scheduledDepartureTime.toISOString()
        if (prefISOTime !== stopISOTime) return false
      }

      return stop.stopName === stopName
    })

    if (typeof visitNum === 'undefined') visitNum = 1
    let matchingStop = matchingStops[visitNum - 1]

    if (matchingStop) this.#updateStop(matchingStop, stopData)
    else this.#createStop(stopName, stopData)
  }

  async updateStopByID(stopGTFSID, stopSequence, dbStops, stopData) {
    let stopRange = typeof stopSequence === 'number' ? this.#stops.slice(Math.max(0, stopSequence - 5), stopSequence + 5) : this.#stops
    const matchingStop = stopRange.find(stop => {
      return stop.stopGTFSID === stopGTFSID
    })

    if (matchingStop) return this.#updateStop(matchingStop, stopData)
    const dbStopData = await dbStops.findDocument({
      'bays': {
        $elemMatch: {
          stopGTFSID,
          mode: this.mode
        }
      }
    })

    if (!dbStopData) return
    const bayData = dbStopData.bays.find(bay => bay.stopGTFSID === stopGTFSID && bay.mode === this.mode)
    this.#createStop(bayData.fullStopName, {
      suburb: bayData.suburb,
      stopNumber: bayData.stopNumber,
      platform: bayData.platform,
      ...stopData,
    })
  }

  #updateStop(matchingStop, stopData) {
    let existingSchTime = matchingStop.scheduledDepartureTime.toISOString()
    let newArrivalTime = stopData.scheduledArrivalTime ? utils.parseTime(stopData.scheduledArrivalTime) : null

    if (stopData.scheduledDepartureTime && (existingSchTime !== stopData.scheduledDepartureTime)) {
      let oldDeparture = matchingStop.scheduledDepartureTime
      let oldArrival = matchingStop.scheduledArrivalTime
      matchingStop.scheduledDepartureTime = stopData.scheduledDepartureTime

      // A stored trip always has an explicit arrival, so unless the update gives a new
      // one, move it with the departure to keep the dwell. Otherwise a retime moved only
      // departures and every later stop showed a fake Arr/Dep layover (X199, 12/12/26).
      if (!newArrivalTime) {
        matchingStop.scheduledArrivalTime = oldArrival.add(matchingStop.scheduledDepartureTime.diff(oldDeparture))
      }

      this.addChange({
        type: 'stop-time-change',
        stopName: matchingStop.stopName,
        oldVal: existingSchTime,
        newVal: stopData.scheduledDepartureTime
      })
    }

    // An arrival given by the update always wins, with or without a new departure
    if (newArrivalTime && !newArrivalTime.isSame(matchingStop.scheduledArrivalTime)) {
      matchingStop.scheduledArrivalTime = newArrivalTime
    }

    if (stopData.estimatedDepartureTime) {
      matchingStop.estimatedDepartureTime = stopData.estimatedDepartureTime
      matchingStop.delayChanged = true
    }

    if (stopData.platform) {
      let newPlatform = stopData.platform.toString()
      if (matchingStop.platform !== newPlatform) this.addChange({
        type: 'platform-change',
        stopGTFSID: matchingStop.stopGTFSID,
        oldVal: matchingStop.platform,
        newVal: newPlatform
      })
      matchingStop.platform = newPlatform
    }

    if (typeof stopData.cancelled !== 'undefined') {
      if (matchingStop.cancelled !== stopData.cancelled) this.addChange({
        type: 'stop-cancelled',
        stopGTFSID: matchingStop.stopGTFSID,
        oldVal: matchingStop.cancelled,
        newVal: stopData.cancelled
      })
      matchingStop.cancelled = stopData.cancelled
    }
  }

  #createStop(stopName, stopData) {
    if (stopData.additional && stopData.cancelled) return
    if (!stopData.scheduledDepartureTime && stopData.estimatedDepartureTime) {
      stopData.scheduledDepartureTime = stopData.estimatedDepartureTime
    }

    let stop = new TimetableStop(
      this.#operationDay.clone(),
      stopName,
      stopData.suburb,
      stopData.stopNumber,
      stopData.stopGTFSID,
      stopData.scheduledDepartureTime,
      stopData.estimatedDepartureTime,
      {
        platform: stopData.platform,
        cancelled: stopData.cancelled,
        additional: stopData.additional
      }
    )

    this.addChange({
      type: 'add-stop',
      stopGTFSID: stopData.stopGTFSID
    })
    this.#stops.push(stop)
  }

  static canProcessDBTrip (timetable) { return true }

}

export class MetroLiveTimetable extends LiveTimetable {

  static canProcessDBTrip(timetable) {
    return timetable.mode === 'metro train'
  }

  setConsist(fullConsist, forceUpdate) {
    if (!fullConsist) return
    if (fullConsist instanceof Array && !(fullConsist[0] instanceof Array)) fullConsist = [ fullConsist ]

    const consist = fullConsist.reduce((acc, e) => acc.concat(e), [])
    if (!forceUpdate) {
      if (!consist || !consist.length || this._vehicleForced) return
      let hasFormingChange = this.changes.find(change => change.type === 'forming-change')
      if (hasFormingChange && this.vehicle && this.vehicle.consist) {
        let lastStop = this.stops[this.stops.length - 1]
        // Block changes in the last 10min of the trip
        if (lastStop && lastStop.scheduledDepartureTime.diff(utils.now(), 'minutes') < 10) return
      }
    }

    const firstVehicle = fullConsist[0]
    const rearVehicle = fullConsist[1]
    if (!firstVehicle) return

    const type = metroTypes[firstVehicle[0]]
    const rearType = rearVehicle && metroTypes[rearVehicle[0]]
    let typeDescriptor = type ? type.type : 'Unknown'

    let variant = this.getVariant([ type?.variant, rearType?.variant ])
    let newVal = { size: consist.length, type: typeDescriptor, consist: fullConsist }
    if (variant) newVal.variant = variant

    if (this._vehicle) {
      const originalConsist = this._vehicle.consist.reduce((acc, e) => acc.concat(e), [])
      if (
        fullConsist.length === 1 &&
        consist.length === 3 &&
        this._vehicle.consist.length === 2
      ) {
        if (originalConsist.includes(firstVehicle[0])) return
      } else if (
        fullConsist.length === 1 &&
        consist.length === 3 &&
        this._vehicle.consist.length === 1 && 
        this._vehicle.size === 3 && 
        typeDescriptor === this._vehicle.type
      ) {
        if (consist[0] === originalConsist[0]) return
        let oldVal = { ...this._vehicle, consist: this._vehicle.consist.slice(0) }
        let newVal = { ...this._vehicle, size: 6, consist: this._vehicle.consist.concat(fullConsist) }

        let variant = this.getVariant([ oldVal?.variant, type?.variant ])
        if (variant) newVal.variant = variant

        this.addChange({
          type: 'veh-change',
          oldVal,
          newVal
        })

        this._vehicle = newVal
        return
      } else if (consist.join('-') === originalConsist.join('-')) return
    }

    this.addChange({
      type: 'veh-change',
      oldVal: this._vehicle || null,
      newVal
    })

    this._vehicle = newVal
  }

  getLocationDatabaseKeyValues() {
    return super.getLocationDatabaseKeyValues().map(({ key, value, trip }) => ({
      key,
      value: {
        ...value,
        tripData: {
          date: trip.operationDay,
          runID: trip.runID,
          line: trip.routeName
        }
      },
      trip
    }))
  }
}

export class VLineLiveTimetable extends LiveTimetable {

  static canProcessDBTrip(timetable) {
    return timetable.mode === 'regional train'
  }

  #getType(consist) {
    const first = consist[0]
    if (!first) return 'Unknown'
    if (first.match(/^VL\d+/)) return 'VLocity'
    if (first.match(/^7\d+/)) return 'Sprinter'
    if (first.match(/^N\d+/)) return 'N Class'
    return 'Unknown'
  }

  getMinimumSize(consist, type) {
    if (type === 'VLocity') return 3
    return consist.length
  }

  setConsist(fullConsist, forceUpdate) {
    if (!fullConsist || !fullConsist.length) return
    if (fullConsist instanceof Array && !(fullConsist[0] instanceof Array)) fullConsist = [ fullConsist ]

    const consist = fullConsist.reduce((acc, e) => acc.concat(e), [])

    const type = this.#getType(consist)
    const size = this._vehicle ? this._vehicle.size : this.getMinimumSize(consist, type)

    const newVal = {
      size,
      type,
      consist: fullConsist
    }

    if (this._vehicle && consist.join('-') === this._vehicle.consist.join('-')) return

    this.addChange({
      type: 'veh-change',
      oldVal: this._vehicle || null,
      newVal
    })

    this._vehicle = newVal
  }

  getLocationDatabaseKeyValues() {
    return super.getLocationDatabaseKeyValues().map(({ key, value, trip }) => ({
      key,
      value: {
        ...value,
        tripData: {
          date: trip.operationDay,
          runID: trip.runID,
          line: trip.routeName
        }
      },
      trip
    }))
  }
}

export class BusLiveTimetable extends LiveTimetable {

  static canProcessDBTrip(timetable) {
    return timetable.mode === 'bus'
  }

  toTrackerDatabase() {
    const parentData = super.toTrackerDatabase()
    if (!parentData) return null

    const { origin, destination } = this._getUpdatedOriginDest()

    parentData.origin = origin
    parentData.destination = destination

    if (this.routeNumber) parentData.routeNumber = this.routeNumber
    parentData.depot = parentData.runID.slice(0, 2)

    return parentData
  }

}