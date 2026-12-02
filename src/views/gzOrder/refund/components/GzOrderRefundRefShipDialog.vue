<template>
    <el-dialog title="引用备货出库单（仅带科室仍有库存的明细）" :visible.sync="refShipOpen" width="900px" append-to-body>
      <el-tabs v-model="refShipTabStatus" @tab-click="loadRefShipList">
        <el-tab-pane label="未引用" name="0" />
        <el-tab-pane label="部分引用" name="1" />
        <el-tab-pane label="全部引用" name="2" />
        <el-tab-pane label="全部单据" name="all" />
      </el-tabs>
      <el-table :data="refShipList" v-loading="refShipLoading" highlight-current-row
                @row-click="onRefShipRowClick" max-height="360" border size="small">
        <el-table-column type="index" width="50" label="#" align="center"/>
        <el-table-column label="出库单号" prop="shipmentNo" min-width="140" show-overflow-tooltip/>
        <el-table-column label="仓库" min-width="100" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.warehouse && scope.row.warehouse.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="科室" min-width="100" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.department && scope.row.department.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="退库引用" width="90" align="center">
          <template slot-scope="scope">
            <span v-if="scope.row.tkRefStatus === 2">全部引用</span>
            <span v-else-if="scope.row.tkRefStatus === 1">部分引用</span>
            <span v-else>未引用</span>
          </template>
        </el-table-column>
      </el-table>
      <span slot="footer" class="dialog-footer">
        <el-button class="spd-btn spd-btn--secondary" @click="refShipOpen = false">取 消</el-button>
        <el-button type="primary" class="spd-btn spd-btn--primary" :disabled="refShipTabStatus === '2'" :title="refShipTabStatus === '2' ? '当前页签仅供查阅，不能带入' : ''" @click="confirmRefShipment">确 定</el-button>
      </span>
    </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'GzOrderRefundRefShipDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'Refund' && vm.gzRefundGoodsEntryList !== undefined)],
  inheritAttrs: false
}
</script>
