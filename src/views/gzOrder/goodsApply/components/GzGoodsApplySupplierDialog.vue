<template>
    <el-dialog
      title="请先选择供应商"
      :visible.sync="refSupplierPickOpen"
      width="480px"
      append-to-body
      :close-on-click-modal="false"
      @closed="refPendingSupplierId = null"
    >
      <p style="margin:0 0 12px;color:#909399;font-size:13px">引用备货退库单带出明细前，需要先选择退货供应商；取消则不写表头、不带明细。</p>
      <el-form label-width="70px" size="small">
        <el-form-item label="供应商" required>
          <SelectSupplier v-model="refPendingSupplierId" :onlyEnabled="true" placeholder="供应商" />
        </el-form-item>
      </el-form>
      <span slot="footer" class="dialog-footer">
        <el-button class="spd-btn spd-btn--secondary" @click="refSupplierPickOpen = false">取 消</el-button>
        <el-button type="primary" class="spd-btn spd-btn--primary" @click="confirmRefThSupplierPick">确 定</el-button>
      </span>
    </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import SelectSupplier from '@/components/SelectModel/SelectSupplier'

export default {
  name: 'GzGoodsApplySupplierDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'GoodsApply' && vm.refRsThOpen !== undefined)],
  components: { SelectSupplier },
  inheritAttrs: false
}
</script>
