import { mount } from './player.js'
import { marbles } from './modes/marbles/mode.js'
import { horses } from './modes/horses/mode.js'

import { arena } from './modes/arena/mode.js'
mount([marbles, horses, arena])
